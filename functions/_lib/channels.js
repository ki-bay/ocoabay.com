// Shared omnichannel logic: normalises any inbound message into the same conversation +
// agent loop used by web chat. Thin per-channel adapters call handleInbound().
import { runAgent } from "./agent.js";

// Matches a short, standalone negative/closing reply ("no", "no gracias", "that's all"...) —
// only meaningful right after the AI's own closing question (checked separately below), so a
// customer mid-conversation saying "no" to something else never falsely triggers a report.
const CLOSING_NEGATIVE_RE = /^(no|no gracias|no,\s*gracias|nada mas|nada más|eso es todo|eso seria todo|eso sería todo|no necesito nada mas|no necesito nada más|estoy bien|no por ahora|nope|no thanks|that'?s all|all good|thanks|gracias)$/i;
const CLOSING_QUESTION_RE = /algo\s*m[aá]s|something else/i;
// A short standalone thanks/goodbye ("gracias", "ok perfecto 🙏", "bye") after the bot has answered
// also ends the conversation. Trailing emoji/punctuation are ignored; anything longer is a new question.
const GOODBYE_RE = /^(ok(ay)?|okey|dale)?[ ,.]*((muchas|mil) )?(gracias|thanks?( you)?|thank u|ty|perfecto|listo|genial|excelente|de acuerdo|vale|bye|adi[oó]s|chao|chau|nos vemos|hasta luego|buenas noches|bendiciones|great|perfect)([ ,.]+(gracias|thanks|bye|adi[oó]s|chao|bendiciones|nos vemos|igualmente))*$/i;
const isGoodbye = (text) => {
  const t = (text || "").trim().replace(/[\p{Extended_Pictographic}\uFE0F\s.!¡,]+$/u, "");
  return t.length > 0 && t.length <= 60 && GOODBYE_RE.test(t);
};

// When is a conversation "finished"? The first of:
//   1. the customer closes it: "no"/"gracias" to the bot's "¿algo más?", or a short thanks/goodbye;
//   2. a booking matching the customer is confirmed (transcriptsForCustomer, from the booking alert);
//   3. the bot hands over to a human (escalate_to_human);
//   4. 20 minutes without new messages (cs-digest cron).
// Each sends one transcript To cs@ / CC info@. If the customer writes again afterwards, the next
// transcript is a follow-up with only the new messages.
export function closesConversation(userText, lastBotMessage) {
  if (!lastBotMessage) return false;
  return (CLOSING_QUESTION_RE.test(lastBotMessage) && CLOSING_NEGATIVE_RE.test((userText || "").trim())) || isGoodbye(userText);
}

export function detectLang(text, fallback) {
  if (fallback) return fallback;
  var t = (text || "").toLowerCase();
  if (/[áéíóúñ¿¡]/.test(t) || /\b(hola|gracias|cu[aá]nto|precio|reserva\w*|disponib\w*|buen[oa]s?|por favor|d[ií]as?|tardes|noches|quiero|quisiera|d[oó]nde|comprar|vinos?|para|personas|ma[ñn]ana|hoy|necesito|informaci[oó]n|puedo|tienen|saludos)\b/.test(t)) return "es";
  return "en";
}

function offline(lang) {
  return lang === "es"
    ? "¡Hola! En este momento el asistente no está disponible. Reserva en https://ocoabay.com/book/, llámanos al +1 (849) 876-6563 o escríbenos por WhatsApp al +1 (809) 866-1007."
    : "Hi! Our assistant is offline right now. Book at https://ocoabay.com/book/, call us at +1 (849) 876-6563 or WhatsApp us at +1 (809) 866-1007.";
}

// Meta (WhatsApp/Instagram) webhook signature check: X-Hub-Signature-256: sha256=<hmac>.
export async function verifyMeta(rawBody, header, appSecret) {
  if (!appSecret) return true;            // not configured (dev) → allow
  if (!header) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(appSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(rawBody));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  const expected = "sha256=" + hex;
  if (expected.length !== header.length) return false;
  let diff = 0; for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ header.charCodeAt(i);
  return diff === 0;
}

// The AI is told to wrap tour names/prices in **markdown bold** (see systemPrompt in agent.js) —
// the web widget renders that as real <strong> bold, but WhatsApp/Instagram/email have no such
// renderer, so it would show up as literal asterisks. WhatsApp has its own single-asterisk bold
// syntax (renders for real in the app); Instagram DMs and plain-text email have no bold support
// at all, so the markers are just stripped, keeping the text clean either way.
function formatForChannel(text, channel) {
  if (channel === "whatsapp") return text.replace(/\*\*(.+?)\*\*/g, "*$1*");
  return text.replace(/\*\*(.+?)\*\*/g, "$1");
}

export async function handleInbound(env, sql, { channel, externalId, text, name }) {
  let conv = await sql`select id, language, status, transcript_sent_at from conversations where channel = ${channel} and external_id = ${externalId}`;
  let convId, lang, transcriptSentAt = null, lastBotMessage = null;
  if (conv.length) {
    convId = conv[0].id; lang = conv[0].language || "en"; transcriptSentAt = conv[0].transcript_sent_at;
    // A conversation opened with a word we didn't recognise as Spanish ("Buenos dias") was stuck in English:
    // switch to Spanish as soon as the customer clearly writes in Spanish.
    if (lang !== "es" && detectLang(text) === "es") { lang = "es"; await sql`update conversations set language = 'es' where id = ${convId}`; }
    const lastAssistant = await sql`select content from messages where conversation_id = ${convId} and role = 'assistant' order by at desc limit 1`;
    lastBotMessage = lastAssistant.length ? lastAssistant[0].content : null;
  } else {
    lang = detectLang(text);
    const c = await sql`insert into conversations (channel, external_id, language) values (${channel}, ${externalId}, ${lang}) returning id`;
    convId = c[0].id;
    if (name) { try { await sql`insert into customers (email, name) values (${channel + ":" + externalId}, ${name}) on conflict (email) do nothing`; } catch (_) {} }
  }
  const closing = closesConversation(text, lastBotMessage);
  await sql`insert into messages (conversation_id, role, content) values (${convId}, 'user', ${text})`;
  await sql`update conversations set updated_at = now() where id = ${convId}`;

  let reply, escalated = false;
  if (!env.ANTHROPIC_API_KEY) {
    reply = offline(lang);
  } else {
    const prior = await sql`select role, content from messages where conversation_id = ${convId} and role in ('user','assistant') order by at desc limit 12`;
    const history = prior.reverse().map((m) => ({ role: m.role, content: m.content || "" }));
    const t0 = Date.now();
    // origin must match exactly what get_booking_link/get_page_link build their URLs from —
    // sanitizeLinks() strips any link whose origin doesn't match this value character-for-character,
    // so leaving it undefined here silently deleted every real link the model wrote for
    // WhatsApp/Instagram replies. Reads PUBLIC_URL so switching test.ocoabay.com -> ocoabay.com
    // later is a secret change, not a code change.
    const out = await runAgent(env, sql, { lang, conversationId: convId, history, origin: env.PUBLIC_URL || "https://ocoabay.com" });
    reply = formatForChannel(out.text || offline(lang), channel); escalated = out.escalated;
    try {
      await sql`insert into agent_runs (conversation_id, model, latency_ms, tools_called, escalated)
        values (${convId}, ${env.AGENT_MODEL || "claude-haiku-4-5-20251001"}, ${Date.now() - t0}, ${JSON.stringify(out.toolsCalled || [])}, ${!!escalated})`;
    } catch (_) {}
  }
  await sql`insert into messages (conversation_id, role, content) values (${convId}, 'assistant', ${reply})`;
  if (escalated) {
    await sql`update conversations set status = 'handoff' where id = ${convId}`;
    try { await emailTranscript(env, sql, convId, channel, externalId, "handoff"); } catch (_) {}
  } else if (closing) {
    try { await emailTranscript(env, sql, convId, channel, externalId, "closed"); } catch (e) { console.log("emailTranscript (closed) failed:", e.message); }
  }
  return { convId, reply, escalated, lang };
}

// Emails the conversation transcript To cs@ / CC info@ (bilingual). The first email has the whole
// conversation; later ones (customer wrote again) only the messages since the previous transcript.
// Skipped when the customer has written nothing new since then. reason: closed | booked | handoff | digest.
const OUTCOME = {
  closed: ["✅", "Finished", "Conversación finalizada"],
  booked: ["✅", "Booked", "Reservó"],
  handoff: ["⚠️", "Needs a human", "Requiere atención humana"],
  digest: ["💬", "No reply for 20 min", "Sin respuesta en 20 min"],
};
const CHANNEL = { whatsapp: "WhatsApp", instagram: "Instagram", web: "Web chat", email: "Email", messenger: "Messenger" };

// Postgres regex (case-insensitive) for chats about photo sessions — kept specific so that "fotos del menú"
// style questions don't get copied to the photographer.
const PHOTO_RE = "(fot[oó]graf|photograph|sesi[oó]n(es)? de fotos?|sesi[oó]n fotogr|photo ?(shoot|session)|pre ?-?boda|preboda|propuesta de matrimonio|pedida de mano|pedir (la )?mano|marriage proposal|engagement (shoot|session|photo)|fotos? (de|para) (boda|pareja|compromiso|quincea|maternidad|cumplea|negocio|empresa|producto)|save the date|headshot)";

export async function emailTranscript(env, sql, convId, channel, externalId, reason) {
  const conv = await sql`select c.language, c.status, c.transcript_sent_at, cu.name, cu.email, cu.phone,
      (select name from customers x where x.email = c.channel || ':' || c.external_id) channel_name
    from conversations c left join customers cu on cu.id = c.customer_id where c.id = ${convId}`;
  if (!conv.length) return;
  const c = conv[0], since = c.transcript_sent_at;
  const msgs = since
    ? await sql`select role, content, at from messages where conversation_id = ${convId} and at > ${since} order by at`
    : await sql`select role, content, at from messages where conversation_id = ${convId} order by at`;
  if (!msgs.some((m) => m.role === "user")) return;
  const fmt = (d) => new Intl.DateTimeFormat("es-DO", { dateStyle: "short", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(d));
  const esc = (t) => String(t || "").replace(/</g, "&lt;");
  const rows = msgs.map((m) =>
    `<p style="margin:6px 0"><small style="color:#999">${fmt(m.at)}</small> <strong>${m.role === "user" ? "Customer / Cliente" : (m.role === "assistant" ? "Assistant / Asistente" : m.role)}:</strong> ${esc(m.content)}</p>`).join("");
  const [icon, en, es] = OUTCOME[reason] || ["💬", "Transcript", "Transcripción"];
  const ch = CHANNEL[channel] || channel;
  let name = c.name || c.channel_name;
  // Instagram DMs: staff need the person's name / @username to find them, not just the numeric id.
  if (!name && channel === "instagram" && externalId) {
    name = await igFetchName(env, externalId);
    if (name) { try { await sql`insert into customers (email, name) values (${"instagram:" + externalId}, ${name}) on conflict (email) do update set name = excluded.name`; } catch (_) {} }
  }
  const waNumber = channel === "whatsapp" && externalId ? String(externalId).replace(/\D/g, "") : "";
  const contact = [
    name && `<strong>${esc(name)}</strong>`,
    waNumber && `<a href="https://wa.me/${waNumber}">+${waNumber}</a> (WhatsApp)`,
    c.phone && !waNumber && esc(c.phone),
    c.email && !c.email.includes(":") && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`,
    channel === "instagram" && (name && name.includes("@") ? `<a href="https://instagram.com/${esc(name.replace(/^.*@/, "").replace(/\)$/, ""))}">Instagram DM</a>` : "Instagram DM"),
    channel === "instagram" && !name && externalId && `IG id ${esc(externalId)}`,
  ].filter(Boolean).join(" · ") || "web visitor";
  const followUp = since ? " (follow-up)" : "";
  // Photo-session chats also go to the official photographer (Babula Shots RD), who sends those quotes.
  // Matched on the whole conversation: the customer's words, or the bot having shared the photo sessions page.
  const [{ photo }] = await sql`select exists (select 1 from messages where conversation_id = ${convId} and (
      (role = 'user' and content ~* ${PHOTO_RE}) or (role = 'assistant' and content ~* '(sesiones-de-fotos|photo-sessions)'))) photo`;
  const { sendEmail, staffRecipients } = await import("./email.js");
  await sendEmail(env, {
    ...staffRecipients(env, photo ? (env.PHOTOGRAPHER_EMAIL || "info@babulashotsrd.com") : ""),
    ...(c.email && !c.email.includes(":") ? { replyTo: c.email } : {}),
    subject: `${photo ? "📷 " : ""}${icon} ${en}${followUp} · ${ch} · ${name || (waNumber ? "+" + waNumber : externalId || "web visitor")}`,
    html: `<div style="font-family:Georgia,serif;max-width:640px;color:#2b1a12">
      <h3 style="color:#6b3f2a;margin-bottom:4px">${icon} ${en} / ${es}${since ? " — follow-up / seguimiento" : ""}</h3>
      <p style="color:#555;margin-top:0">${ch} · ${contact} · Language / Idioma: ${c.language || "en"}</p>
      ${since ? `<p style="color:#777;font-size:13px">Only the messages since the previous email (${fmt(since)}). / Solo los mensajes desde el correo anterior.</p>` : ""}
      <hr style="border:0;border-top:1px solid #eee">${rows}</div>`,
  });
  await sql`update conversations set transcript_sent_at = now() where id = ${convId}`;
}

// A booking was just confirmed: send the transcript ("Booked") of that customer's recent chats that
// have something unsent, matched by email or by WhatsApp number (last 10 digits).
export async function transcriptsForCustomer(env, sql, { email, phone }) {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  const convs = await sql`select c.id, c.channel, c.external_id from conversations c left join customers cu on cu.id = c.customer_id
    where c.updated_at > now() - interval '2 days'
      and ((${email || ""} <> '' and lower(cu.email) = lower(${email || ""}))
        or (${digits} <> '' and length(${digits}) = 10 and c.channel = 'whatsapp' and right(regexp_replace(c.external_id, '[^0-9]', '', 'g'), 10) = ${digits}))
      and exists (select 1 from messages m where m.conversation_id = c.id and m.role = 'user' and m.at > coalesce(c.transcript_sent_at, 'epoch'))
    limit 3`;
  for (const c of convs) { try { await emailTranscript(env, sql, c.id, c.channel, c.external_id, "booked"); } catch (_) {} }
}

// Outbound senders (no-op until creds set).
export async function waSend(env, to, text) {
  if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return { status: 0, body: "whatsapp not configured" };
  if (!text) return { status: 0, body: "empty reply" };
  const post = async (version, addr) => {
    const r = await fetch(`https://graph.facebook.com/${version}/${env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...addr, type: "text", text: { body: text } }),
    });
    // Meta's error body is the only diagnostic we get (token scope, unregistered number, 24h window…).
    return { status: r.status, body: (await r.text().catch(() => "")).slice(0, 300), addr: Object.keys(addr)[0] };
  };
  // Phone-number recipients use "to". Accounts that adopted a WhatsApp username reach us as a
  // business-scoped user ID (BSUID, e.g. "DO.1603…", webhook field from_user_id) and must be
  // addressed with "recipient" — "to" is phone-only and Meta would read the digits as a number.
  // https://developers.facebook.com/documentation/business-messaging/whatsapp/business-scoped-user-ids/
  const addr = /^\d+$/.test(String(to)) ? { to } : { recipient: to };
  return post("v24.0", addr);
}
// Instagram's messaging webhook (unlike WhatsApp's) never includes the sender's profile name in
// the event itself — without this, every IG conversation would show up in admin under just their
// raw scoped ID instead of a real name. Best-effort: some accounts/permission levels restrict this
// lookup, so a failure here just means no name, never a broken conversation.
// The IG User Profile API wants the Page access token (the system-user token is refused), and
// returns name and/or username: we keep "Name (@username)" so staff can find the person in Instagram.
export async function igProfile(env, senderId) {
  if (!env.INSTAGRAM_TOKEN) return { error: "no INSTAGRAM_TOKEN" };
  const tokens = [];
  try {
    if (env.PAGE_ID) {
      const p = await (await fetch(`https://graph.facebook.com/v21.0/${env.PAGE_ID}?fields=access_token&access_token=${env.INSTAGRAM_TOKEN}`)).json();
      if (p && p.access_token) tokens.push(p.access_token);
    }
  } catch (_) {}
  tokens.push(env.INSTAGRAM_TOKEN);
  let last = null;
  for (const t of tokens) {
    try {
      const j = await (await fetch(`https://graph.facebook.com/v21.0/${senderId}?fields=name,username`, { headers: { Authorization: `Bearer ${t}` } })).json();
      if (j && (j.name || j.username)) return { name: j.name || null, username: j.username || null };
      last = j && j.error ? j.error.message : "empty";
    } catch (e) { last = e.message; }
  }
  return { error: last };
}
export async function igFetchName(env, senderId) {
  const p = await igProfile(env, senderId);
  if (!p || p.error) return null;
  return p.name && p.username ? `${p.name} (@${p.username})` : p.name || "@" + p.username;
}
// Sending must go through the connected Facebook Page (POST /{PAGE_ID}/messages with a Page
// access token) — POST /{IG_ACCOUNT_ID}/messages fails with "(#3) Application does not have the
// capability to make this API call" even though the same token can read/receive via the IG
// account directly. Discovered 2026-08-26 debugging session. The Page token is derived fresh from
// the (non-expiring) system-user INSTAGRAM_TOKEN each call rather than cached as its own secret.
export async function igSend(env, to, text) {
  if (!env.INSTAGRAM_TOKEN || !env.PAGE_ID) return null;
  // Fetch OcoaBay's own Page token directly by ID — never list /me/accounts and pick from it,
  // since that also returns OcoaWines' Page (no Messenger permissions set up there), and picking
  // the wrong one causes an intermittent, silently-swallowed-by-the-caller send failure.
  const pageR = await fetch(`https://graph.facebook.com/v21.0/${env.PAGE_ID}?fields=access_token&access_token=${env.INSTAGRAM_TOKEN}`);
  const pageData = await pageR.json().catch(() => ({}));
  if (!pageData.access_token) return null;
  return fetch(`https://graph.facebook.com/v21.0/${env.PAGE_ID}/messages`, {
    method: "POST", headers: { Authorization: `Bearer ${pageData.access_token}`, "content-type": "application/json" },
    body: JSON.stringify({ recipient: { id: to }, message: { text } }),
  });
}
