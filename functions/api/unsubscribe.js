// Unsubscribe link from campaign emails (signed per address, see _lib/campaign.js).
// GET shows a confirmation button (mail scanners pre-fetch links); POST records the opt-out — also the
// RFC 8058 one-click target that Gmail/Yahoo call from the List-Unsubscribe header.
import { neon } from "@neondatabase/serverless";
import { timingSafeEqualStr } from "../_lib/auth.js";
import { unsubSig, ensureCampaignTables } from "../_lib/campaign.js";

const page = (body, status = 200) => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Darme de baja · OcoaBay</title><style>body{font-family:system-ui,sans-serif;background:#F8F5F2;color:#212121;margin:0;padding:40px 16px}
main{max-width:520px;margin:0 auto;background:#fff;border:1px solid #e3d8cd;padding:28px}h1{color:#74181B;font-weight:500;margin:0 0 10px}
button{background:#E8C46A;color:#4a1416;border:0;padding:14px 22px;font-size:16px;font-weight:700;border-radius:6px;cursor:pointer}
a{color:#74181B}p{line-height:1.5}</style></head><body><main>${body}</main></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });

async function check(env, url) {
  const e = (url.searchParams.get("e") || "").toLowerCase(), sig = url.searchParams.get("sig") || "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return null;
  return timingSafeEqualStr(sig, await unsubSig(env, e)) ? { e, sig } : null;
}

export async function onRequestGet({ request, env }) {
  const u = await check(env, new URL(request.url));
  if (!u) return page("<h1>Enlace no válido</h1><p>Escríbenos a <a href='mailto:info@ocoabay.com'>info@ocoabay.com</a> y te damos de baja.</p>", 403);
  return page(`<h1>Darme de baja</h1><p>¿No quieres recibir más correos de OcoaBay en <b>${u.e.replace(/</g, "&lt;")}</b>?</p>
    <form method="post" action="/api/unsubscribe?e=${encodeURIComponent(u.e)}&sig=${u.sig}"><button type="submit">Sí, darme de baja · Unsubscribe</button></form>`);
}

export async function onRequestPost({ request, env }) {
  const u = await check(env, new URL(request.url));
  if (!u) return page("<h1>Enlace no válido</h1>", 403);
  const sql = neon(env.DATABASE_URL);
  await ensureCampaignTables(sql);
  await sql`insert into email_unsubscribes (email, source) values (${u.e}, 'campaign link') on conflict do nothing`;
  await sql`update campaign_sends set status = 'skipped', error = 'unsubscribed' where lower(email) = ${u.e} and status = 'pending'`;
  return page("<h1>Listo</h1><p>Ya no recibirás más correos de campañas de OcoaBay. · You've been unsubscribed.</p>");
}
