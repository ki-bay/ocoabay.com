// Corporate gift quote requests from /regalos-corporativos/ and /en/corporate-gifts/.
// Stored in submissions (source_page "corporate-gifts"), emailed To cs@ / CC info@ (staffRecipients; reply-to inbox CORPORATE_EMAIL,
// default info@ocoabay.com) with Reply-To set to the requester, plus a short confirmation to the requester.
import { neon } from "@neondatabase/serverless";
import { sendEmail, staffRecipients } from "../_lib/email.js";

const ALLOWED_ORIGINS = new Set(["https://ocoabay.com", "https://www.ocoabay.com", "https://test.ocoabay.com"]);
const EVENT_TYPES = { "year-end": "Fiesta de fin de año", "team-building": "Team building", meeting: "Reunión o retiro", launch: "Lanzamiento o incentivo", gifts: "También regalos de Navidad" };
const INTERESTS = { kibay: "KiBay Espumante", "french-colombard": "French Colombard", rose: "Rosé", mix: "Caja mixta", "gift-card": "Tarjeta de regalo / experiencia", event: "Fiesta de fin de año en el viñedo" };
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
  const kind = p.kind === "events" ? "events" : "gifts";
  const OPTS = kind === "events" ? EVENT_TYPES : INTERESTS;
  const q = {
    kind, lang: p.lang === "en" ? "en" : "es",
    company: clip(p.company), name: clip(p.name), email: clip(p.email), phone: clip(p.phone, 40),
    quantity: clip(p.quantity, 20), city: clip(p.city, 80), needed_by: clip(p.needed_by, 20),
    interest: [].concat(p.interest || []).filter((v) => OPTS[v]),
    logo: p.logo === "yes", message: clip(p.message, 2000), utm: clip(p.utm, 300),
  };
  if (!q.company || !q.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(q.email)) return json(request, { ok: false, error: "Missing company, name or email" }, 400);

  const sql = neon(env.DATABASE_URL);
  // A form that emails whatever address is typed in can be abused to spam strangers: cap it per address.
  const [{ n }] = await sql`select count(*)::int n from submissions where lower(email) = lower(${q.email}) and created_at > now() - interval '1 day' and raw->>'kind' in ('corporate-gifts', 'corporate-events')`;
  if (n >= 3) return json(request, { ok: true });
  const ev = kind === "events";
  const source = ev ? (q.lang === "en" ? "/en/corporate-events/" : "/eventos-corporativos/") : (q.lang === "en" ? "/en/corporate-gifts/" : "/regalos-corporativos/");
  await sql`insert into submissions (name, email, message, source_page, raw)
            values (${q.name}, ${q.email}, ${`[${ev ? "Evento corporativo" : "Regalos corporativos"}] ${q.company} · ${q.quantity} · ${q.message}`.slice(0, 2500)}, ${source}, ${JSON.stringify({ ...q, kind: `corporate-${kind}` })})`;

  const rows = [["Empresa", q.company], ["Contacto", q.name], ["Correo", q.email], ["Teléfono", q.phone], [ev ? "Personas" : "Cantidad", q.quantity],
    [ev ? "Tipo de evento" : "Le interesa", q.interest.map((v) => OPTS[v]).join(", ")], ...(ev ? [] : [["Logo impreso", q.logo ? "Sí" : "No"]]),
    [ev ? "Grupo viene de" : "Ciudad de entrega", q.city], [ev ? "Fecha preferida" : "Para cuándo", q.needed_by], ["Mensaje", q.message], ["Idioma", q.lang.toUpperCase()], ["Origen (UTM)", q.utm]]
    .filter(([, v]) => v).map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#6b5f58;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0;white-space:pre-line">${esc(v)}</td></tr>`).join("");
  const inbox = env.CORPORATE_EMAIL || "info@ocoabay.com";
  await sendEmail(env, {
    ...staffRecipients(env), replyTo: q.email,
    subject: ev ? `Cotización evento corporativo · ${q.company} · ${q.quantity || "?"} personas` : `Cotización regalos corporativos · ${q.company} · ${q.quantity || "?"} regalos`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:600px;color:#212121"><h2 style="color:#74181B;margin:0 0 12px">Nueva solicitud de cotización · ${ev ? "evento" : "regalos"}</h2>
      <table style="border-collapse:collapse;font-size:14px">${rows}</table>
      <p style="font-size:13px;color:#6b5f58;margin-top:16px">Responde a este correo para contestar directamente a ${esc(q.email)}.</p></div>`,
  });
  const es = q.lang === "es";
  await sendEmail(env, {
    to: q.email, replyTo: inbox, bccStaff: true,
    subject: ev ? (es ? "Recibimos tu solicitud · Eventos OcoaBay" : "We received your request · OcoaBay events")
      : (es ? "Recibimos tu solicitud · Regalos corporativos OcoaBay" : "We received your request · OcoaBay corporate gifts"),
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;color:#212121;line-height:1.55">
      <h2 style="color:#74181B;margin:0 0 12px">${es ? `¡Gracias, ${esc(q.name)}!` : `Thank you, ${esc(q.name)}!`}</h2>
      <p>${ev ? (es ? `Recibimos tu solicitud de evento para <b>${esc(q.company)}</b>. Te enviaremos una propuesta con el plan y el precio desde ${inbox}.`
        : `We received your event request for <b>${esc(q.company)}</b>. We'll send you a proposal with the plan and pricing from ${inbox}.`) : es ? `Recibimos tu solicitud de regalos para <b>${esc(q.company)}</b>. Te enviaremos la cotización con precio por volumen y costo de entrega desde ${inbox}.`
        : `We received your gift request for <b>${esc(q.company)}</b>. We'll send your quote with volume pricing and delivery cost from ${inbox}.`}</p>
      <p>${es ? "Mientras tanto, puedes ver nuestros vinos en" : "Meanwhile, you can browse our wines at"} <a href="https://ocoabay.com/store/" style="color:#74181B">ocoabay.com/store</a>.</p>
      <p style="color:#6b5f58;font-size:13px">OcoaBay · Bahía de Ocoa, República Dominicana · ${es ? "Venta solo a mayores de 18 años." : "Sold only to adults 18+."}</p></div>`,
  });
  return json(request, { ok: true });
}
