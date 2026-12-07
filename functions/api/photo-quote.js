// Photo session quote requests from /sesiones-de-fotos/ and /en/photo-sessions/.
// Stored in submissions (raw.kind "photo-session"), emailed To cs@ / CC info@ + Babula Shots RD (the official
// photographer, who sends the quote) with Reply-To set to the requester, plus a confirmation to the requester.
import { neon } from "@neondatabase/serverless";
import { sendEmail, staffRecipients } from "../_lib/email.js";
import { SESSION_TYPES, PRICE, PHOTOGRAPHER, PHOTO_PATHS } from "../_lib/photo-sessions.js";

const ALLOWED_ORIGINS = new Set(["https://ocoabay.com", "https://www.ocoabay.com", "https://test.ocoabay.com"]);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clip = (v, n = 200) => String(v ?? "").trim().slice(0, n);

function json(request, d, status = 200) {
  const headers = { "Content-Type": "application/json" };
  const origin = request.headers.get("Origin") || "";
  if (ALLOWED_ORIGINS.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return new Response(JSON.stringify(d), { status, headers });
}

export async function onRequestPost({ request, env }) {
  let p;
  try { p = await request.json(); } catch (_) { return json(request, { ok: false, error: "Invalid body" }, 400); }
  if (p.website) return json(request, { ok: true }); // honeypot: bots fill the hidden field
  const lang = p.lang === "en" ? "en" : "es";
  const types = Object.fromEntries(SESSION_TYPES.es), typesLang = Object.fromEntries(SESSION_TYPES[lang]);
  const q = {
    lang, name: clip(p.name), email: clip(p.email), phone: clip(p.phone, 40),
    session_type: types[p.session_type] ? p.session_type : "", people: clip(p.people, 10), date: clip(p.date, 20),
    message: clip(p.message, 2000), utm: clip(p.utm, 300),
  };
  if (!q.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(q.email)) return json(request, { ok: false, error: "Missing name or email" }, 400);

  const sql = neon(env.DATABASE_URL);
  // A form that emails whatever address is typed in can be abused to spam strangers: cap it per address.
  const [{ n }] = await sql`select count(*)::int n from submissions where lower(email) = lower(${q.email}) and created_at > now() - interval '1 day' and raw->>'kind' = 'photo-session'`;
  if (n >= 3) return json(request, { ok: true });
  const typeEs = types[q.session_type] || "—";
  await sql`insert into submissions (name, email, message, source_page, raw)
            values (${q.name}, ${q.email}, ${`[Sesión de fotos] ${typeEs} · ${q.people || "?"} personas · ${q.date || "sin fecha"} · ${q.message}`.slice(0, 2500)}, ${PHOTO_PATHS[lang]}, ${JSON.stringify({ ...q, kind: "photo-session" })})`;

  const rows = [["Tipo de sesión", typeEs], ["Nombre", q.name], ["Correo", q.email], ["Teléfono / WhatsApp", q.phone], ["Personas", q.people],
    ["Fecha preferida", q.date], ["Mensaje", q.message], ["Idioma", lang.toUpperCase()], ["Origen (UTM)", q.utm]]
    .filter(([, v]) => v).map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#6b5f58;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0;white-space:pre-line">${esc(v)}</td></tr>`).join("");
  await sendEmail(env, {
    ...staffRecipients(env, PHOTOGRAPHER.email), replyTo: q.email,
    subject: `📷 Cotización sesión de fotos · ${typeEs} · ${q.name}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:600px;color:#212121"><h2 style="color:#74181B;margin:0 0 12px">Nueva solicitud · sesión de fotos en OcoaBay</h2>
      <table style="border-collapse:collapse;font-size:14px">${rows}</table>
      <p style="font-size:14px;margin-top:16px">Precios publicados: sesión desde US$${PRICE.session} (${PHOTOGRAPHER.name}) + US$${PRICE.location} acceso a OcoaBay.</p>
      <p style="font-size:13px;color:#6b5f58">${PHOTOGRAPHER.name} envía la cotización. Responde a este correo para contestar directamente a ${esc(q.email)}.</p></div>`,
  });
  const es = lang === "es";
  await sendEmail(env, {
    to: q.email, replyTo: PHOTOGRAPHER.email, bccStaff: true,
    subject: es ? "Recibimos tu solicitud · Sesión de fotos en OcoaBay" : "We received your request · Photo session at OcoaBay",
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#212121;line-height:1.55">
      <h2 style="color:#74181B;margin:0 0 12px">${es ? `¡Gracias, ${esc(q.name)}!` : `Thank you, ${esc(q.name)}!`}</h2>
      <p>${es ? `Recibimos tu solicitud de <b>${esc(typesLang[q.session_type] || "sesión de fotos")}</b> en OcoaBay. Nuestro fotógrafo oficial, <b>${PHOTOGRAPHER.name}</b>, te enviará la propuesta y el precio por correo.`
        : `We received your <b>${esc(typesLang[q.session_type] || "photo session")}</b> request at OcoaBay. Our official photographer, <b>${PHOTOGRAPHER.name}</b>, will email you a proposal and price.`}</p>
      <p>${es ? `Como referencia: sesiones desde <b>US$${PRICE.session}</b> + <b>US$${PRICE.location}</b> de acceso a las locaciones de OcoaBay.` : `For reference: sessions from <b>US$${PRICE.session}</b> + <b>US$${PRICE.location}</b> for access to OcoaBay's locations.`}</p>
      <p>${es ? "Mientras tanto, mira el trabajo de" : "Meanwhile, see the work of"} ${PHOTOGRAPHER.name} ${es ? "en" : "at"} <a href="${PHOTOGRAPHER.url}" style="color:#74181B">babulashotsrd.com</a>.</p>
      <p style="color:#6b5f58;font-size:13px">OcoaBay · Bahía de Ocoa, República Dominicana · ${es ? "Llamadas" : "Calls"} +1 (849) 876-6563 · WhatsApp (${es ? "solo mensajes" : "messages only"}) +1 (809) 866-1007</p></div>`,
  });
  return json(request, { ok: true });
}
