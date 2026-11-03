// Shared omnichannel logic: normalises any inbound message into the same conversation +
// agent loop used by web chat. Thin per-channel adapters call handleInbound().
import { runAgent } from "./agent.js";

// Matches a short, standalone negative/closing reply ("no", "no gracias", "that's all"...) —
// only meaningful right after the AI's own closing question (checked separately below), so a
// customer mid-conversation saying "no" to something else never falsely triggers a report.
const CLOSING_NEGATIVE_RE = /^(no|no gracias|no,\s*gracias|nada mas|nada más|eso es todo|eso seria todo|eso sería todo|no necesito nada mas|no necesito nada más|estoy bien|no por ahora|nope|no thanks|that'?s all|all good|thanks|gracias)$/i;
const CLOSING_QUESTION_RE = /algo\s*m[aá]s|something else/i;

export function detectLang(text, fallback) {
  if (fallback) return fallback;
  var t = (text || "").toLowerCase();
  if (/[áéíóúñ¿¡]/.test(t) || /\b(hola|gracias|cu[aá]nto|precio|reserva|disponib|buenas|por favor|d[ií]a)\b/.test(t)) return "es";
  return "en";
}

function offline(lang) {
  return lang === "es"
    ? "¡Hola! En este momento el asistente no está disponible. Reserva en https://ocoabay.com/book/ o llama al +1 (809) 866-1007."
    : "Hi! Our assistant is offline right now. Book at https://ocoabay.com/book/ or call +1 (809) 866-1007.";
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
    const lastAssistant = await sql`select content from messages where conversation_id = ${convId} and role = 'assistant' order by at desc limit 1`;
    lastBotMessage = lastAssistant.length ? lastAssistant[0].content : null;
  } else {
    lang = detectLang(text);
    const c = await sql`insert into conversations (channel, external_id, language) values (${channel}, ${externalId}, ${lang}) returning id`;
    convId = c[0].id;
    if (name) { try { await sql`insert into customers (email, name) values (${channel + ":" + externalId}, ${name}) on conflict (email) do nothing`; } catch (_) {} }
  }
  // The AI's system prompt always closes a finished flow by asking "¿Necesitas ayuda con algo
  // más?" / "Would you need help with something else?" — a short negative reply to exactly that
  // question is the signal a conversation is done, so staff get the transcript automatically
  // instead of relying on someone remembering to check. transcript_sent_at guards against sending
  // twice if the customer says "no" more than once.
  if (!transcriptSentAt && lastBotMessage && CLOSING_QUESTION_RE.test(lastBotMessage) && CLOSING_NEGATIVE_RE.test((text || "").trim())) {
    try { await emailTranscript(env, sql, convId, channel, externalId, "closed"); } catch (e) { console.log("emailTranscript (closed) failed:", e.message); }
  }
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
  }
  return { convId, reply, escalated, lang };
}

// Emails the full conversation transcript to customer service (bilingual). Used on human-handoff
// and by the idle-conversation digest cron. Dedupes via conversations.transcript_sent_at.
export async function emailTranscript(env, sql, convId, channel, externalId, reason) {
  const to = env.CS_EMAIL || "cs@ocoabay.com";
  const conv = await sql`select language, status from conversations where id = ${convId}`;
  if (!conv.length) return;
  const lang = conv[0].language || "en";
  const msgs = await sql`select role, content, at from messages where conversation_id = ${convId} order by at`;
  if (!msgs.length) return;
  const fmt = (d) => new Intl.DateTimeFormat("es-DO", { dateStyle: "short", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(d));
  const rows = msgs.map((m) =>
    `<p style="margin:6px 0"><small style="color:#999">${fmt(m.at)}</small> <strong>${m.role === "user" ? "Customer / Cliente" : (m.role === "assistant" ? "Assistant / Asistente" : m.role)}:</strong> ${(m.content || "").replace(/</g, "&lt;")}</p>`).join("");
  const { sendEmail } = await import("./email.js");
  const banner = reason === "handoff"
    ? "⚠️ Needs a human / Requiere atención humana"
    : reason === "closed"
    ? "✅ Conversation finished / Conversación finalizada"
    : "Conversation transcript / Transcripción de conversación";
  const reasonTag = reason === "handoff" ? "(handoff)" : reason === "closed" ? "(finished)" : "";
  await sendEmail(env, {
    to,
    subject: `OcoaBay CS — ${channel} ${reasonTag} ${externalId || "web"}`,
    html: `<div style="font-family:Georgia,serif;max-width:640px;color:#2b1a12">
      <h3 style="color:#6b3f2a">${banner}</h3>
      <p style="color:#777">Channel / Canal: <strong>${channel}</strong> · Contact / Contacto: ${externalId || "web visitor"} · Language / Idioma: ${lang} · Status: ${conv[0].status}</p>
      <hr style="border:0;border-top:1px solid #eee">${rows}</div>`,
  });
  await sql`update conversations set transcript_sent_at = now() where id = ${convId}`;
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
export async function igFetchName(env, senderId) {
  if (!env.INSTAGRAM_TOKEN) return null;
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${senderId}?fields=name&access_token=${env.INSTAGRAM_TOKEN}`);
    const j = await r.json();
    return (j && j.name) || null;
  } catch (_) { return null; }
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
