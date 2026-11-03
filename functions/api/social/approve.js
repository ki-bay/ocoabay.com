// "Aprobar esta semana" link from the weekly email. GET shows a confirmation page (no changes — email
// scanners pre-fetch links); POST approves every pending post of that week, plus the week's blog
// article (if it is a draft). Signed with HMAC(ADMIN_TOKEN) per date range; no login needed.
import { neon } from "@neondatabase/serverless";
import { timingSafeEqualStr } from "../../_lib/auth.js";
import { weekSig, weekPosts } from "../../_lib/social-digest.js";

const page = (body, status = 200) => new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Aprobar posts · OcoaBay</title><style>body{font-family:system-ui,sans-serif;background:#F8F5F2;color:#212121;margin:0;padding:40px 16px}
main{max-width:520px;margin:0 auto;background:#fff;border:1px solid #e3d8cd;padding:28px}h1{color:#74181B;font-weight:500;margin:0 0 10px}
button{background:#E8C46A;color:#4a1416;border:0;padding:14px 22px;font-size:16px;font-weight:700;border-radius:6px;cursor:pointer}
a{color:#74181B}</style></head><body><main>${body}</main></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });

async function check(env, url) {
  const from = url.searchParams.get("from") || "", to = url.searchParams.get("to") || "", sig = url.searchParams.get("sig") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return null;
  return timingSafeEqualStr(sig, await weekSig(env, from, to)) ? { from, to, sig } : null;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const w = await check(env, url);
  if (!w) return page("<h1>Enlace no válido</h1><p>Abre el admin para aprobar: <a href='/admin/'>ocoabay.com/admin</a>.</p>", 403);
  const posts = await weekPosts(neon(env.DATABASE_URL), w.from, w.to);
  const pending = posts.filter((p) => p.status === "pending").length;
  return page(`<h1>Aprobar posts</h1><p>${w.from} → ${w.to}: <b>${pending}</b> de ${posts.length} posts esperan aprobación.</p>
    <form method="post" action="/api/social/approve?from=${w.from}&to=${w.to}&sig=${w.sig}"><button type="submit">Sí, aprobar ${pending} posts</button></form>
    <p style="margin-top:18px;font-size:14px">¿Quieres cambiar algo antes? <a href="/admin/">Revisar en el admin</a>.</p>`);
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  const w = await check(env, url);
  if (!w) return page("<h1>Enlace no válido</h1>", 403);
  const sql = neon(env.DATABASE_URL);
  const done = await sql`update social_posts set status = 'approved', approved_by = 'email link', approved_at = now(), updated_at = now()
    where kind = 'daily' and status = 'pending' and post_date between ${w.from} and ${w.to} and scheduled_at > now() returning id`;
  const blogs = await sql`update blog_posts set status = 'approved', updated_at = now()
    where status = 'draft' and id in (select post_id from social_posts where kind = 'daily' and post_date between ${w.from} and ${w.to} and post_id is not null) returning id`;
  return page(`<h1>✓ Aprobado</h1><p>${done.length} posts aprobados${blogs.length ? ` y ${blogs.length} artículo del blog` : ""}. Se publicarán a su hora en Instagram y Facebook.</p><p><a href="/admin/">Ver en el admin</a></p>`);
}
