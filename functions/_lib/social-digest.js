// Weekly approval batch for the daily OcoaBay posts: one email per week (Monday 08:00 DR) to the
// approver with every post of that week, and a signed "Approve this week" link. The link opens a
// confirmation page (GET never changes anything — mail scanners pre-fetch links); approving is a POST.
import { sendEmail } from "./email.js";
import { previewToken } from "./blog.js";

const SITE = "https://ocoabay.com";
const KIND = {
  countdown_5: "Cuenta regresiva · 5 días", countdown_4: "Cuenta regresiva · 4 días", countdown_3: "Cuenta regresiva · 3 días",
  countdown_2: "Cuenta regresiva · 2 días", countdown_tomorrow: "Mañana empieza el finde", weekend_today: "Hoy · estás a tiempo", holiday: "Feriado · abrimos hoy",
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ymd = (d) => new Date(d).toISOString().slice(0, 10);

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
}
export const weekSig = (env, from, to) => hmac(env.ADMIN_TOKEN || "", `social-week:${from}:${to}`);

// Posts with post_date in [from, to] (YYYY-MM-DD, inclusive).
export const weekPosts = (sql, from, to) => sql`select s.*, b.status blog_status, t.title blog_title, t.slug blog_slug
  from social_posts s left join blog_posts b on b.id = s.post_id left join blog_translations t on t.post_id = s.post_id and t.lang = 'es'
  where s.kind = 'daily' and s.post_date between ${from} and ${to} order by s.post_date`;

export function kindLabel(caption, post) {
  const dow = new Date(post.post_date).getUTCDay();
  if (/^Hoy es /.test(caption || "")) return KIND.holiday;
  if (dow === 0 || dow === 6) return KIND.weekend_today;
  return dow === 5 ? KIND.countdown_tomorrow : KIND["countdown_" + (6 - dow)];
}

export async function sendWeekDigest(env, sql, from, to) {
  const posts = await weekPosts(sql, from, to);
  if (!posts.length) return { sent: false, reason: "no posts in range" };
  const sig = await weekSig(env, from, to);
  const approveUrl = `${SITE}/api/social/approve?from=${from}&to=${to}&sig=${sig}`;
  const fmt = (d) => new Intl.DateTimeFormat("es-DO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d));
  const time = (d) => new Intl.DateTimeFormat("es-DO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Santo_Domingo" }).format(new Date(d));
  for (const p of posts) if (p.blog_slug) p.blog_preview = `${SITE}/blog/${p.blog_slug}/?preview=${await previewToken(env, p.blog_slug)}`;
  const rows = posts.map((p) => {
    const slides = p.slides || [];
    const blog = p.post_id ? `<div style="margin-top:6px;font-size:13px;color:#74181B"><b>+ Blog:</b> ${esc(p.blog_title || "")} <span style="color:#6b5f58">(${esc(p.blog_status || "")})</span>${p.blog_preview ? ` · <a href="${esc(p.blog_preview)}" style="color:#74181B">leer artículo →</a>` : ""}</div>` : "";
    return `<tr><td style="padding:14px 0;border-bottom:1px solid #e3d8cd;vertical-align:top">
      <div style="font-size:15px;font-weight:600;color:#212121;text-transform:capitalize">${esc(fmt(p.post_date))} · ${esc(time(p.scheduled_at))}</div>
      <div style="font-size:13px;color:#74181B;margin:2px 0 8px">${esc(kindLabel(p.caption, p))} · <span style="color:#6b5f58">${esc(p.status)}</span></div>
      <div>${slides.map((u) => `<img src="${esc(u)}" width="96" height="120" alt="" style="width:96px;height:120px;object-fit:cover;margin:0 4px 4px 0;border-radius:4px">`).join("")}</div>
      <div style="font-size:13px;color:#444;white-space:pre-line;margin-top:6px">${esc((p.caption || "").split("\n\n")[0])}</div>${blog}
    </td></tr>`;
  }).join("");
  const pending = posts.filter((p) => p.status === "pending").length;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:640px;color:#212121">
    <h2 style="color:#74181B;margin:0 0 4px">Posts de OcoaBay para aprobar</h2>
    <p style="margin:0 0 16px;color:#6b5f58">${esc(fmt(from))} – ${esc(fmt(to))} · ${posts.length} posts (Instagram @ocoabayrd + Facebook OcoaBay) · ${pending} esperando aprobación</p>
    <p><a href="${approveUrl}" style="display:inline-block;background:#E8C46A;color:#4a1416;padding:14px 22px;text-decoration:none;font-weight:700;border-radius:6px">Aprobar esta semana</a>
       &nbsp; <a href="${SITE}/admin/" style="color:#74181B">Revisar, editar o saltar días en el admin →</a></p>
    <table style="width:100%;border-collapse:collapse">${rows}</table>
    <p style="font-size:12px;color:#888;margin-top:18px">Los posts que no se aprueben antes de su hora no se publican. Un post se publica a su hora en Instagram y Facebook; si algo falla, recibes un aviso.</p></div>`;
  const to_ = env.SOCIAL_APPROVER || "info@babulashots.pl";
  const r = await sendEmail(env, { to: to_, subject: `OcoaBay · posts para aprobar ${from} → ${to} (${pending} pendientes)`, html });
  return { sent: true, to: to_, posts: posts.length, pending, result: r };
}

// Full plan: every scheduled daily post (date, time, type, photo, caption opening, Thursday article),
// one email — the overview of what is programmed until the Drive photos run out.
export async function sendFullPlan(env, sql, to) {
  const posts = await sql`select s.*, b.status blog_status, t.title blog_title, t.slug blog_slug
    from social_posts s left join blog_posts b on b.id = s.post_id left join blog_translations t on t.post_id = s.post_id and t.lang = 'es'
    where s.kind = 'daily' order by s.post_date`;
  if (!posts.length) return { sent: false, reason: "no posts" };
  const fmt = (d) => new Intl.DateTimeFormat("es-DO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(d));
  const time = (d) => new Intl.DateTimeFormat("es-DO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Santo_Domingo" }).format(new Date(d));
  const STATUS = { pending: "por aprobar", approved: "aprobado", published: "publicado", skipped: "saltado", failed: "falló", missed: "no publicado" };
  const blogs = posts.filter((p) => p.post_id).length;
  let week = "";
  const rows = [];
  for (const p of posts) {
    const d = new Date(p.post_date), monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    if (monday !== week) { week = monday; rows.push(`<tr><td colspan="3" style="padding:18px 0 6px;font-weight:700;color:#74181B;border-bottom:2px solid #74181B">Semana del ${esc(fmt(monday))}</td></tr>`); }
    const preview = p.blog_slug ? `${SITE}/blog/${p.blog_slug}/?preview=${await previewToken(env, p.blog_slug)}` : "";
    rows.push(`<tr><td style="padding:8px 8px 8px 0;border-bottom:1px solid #eee;vertical-align:top;width:76px">
        <img src="${SITE}/blog-img/${esc(p.photo_drive_id)}.jpg?w=400" width="72" height="90" alt="" style="width:72px;height:90px;object-fit:cover;border-radius:4px"></td>
      <td style="padding:8px 8px;border-bottom:1px solid #eee;vertical-align:top;font-size:13px;white-space:nowrap"><b style="text-transform:capitalize">${esc(fmt(p.post_date))}</b><br>${esc(time(p.scheduled_at))}<br><span style="color:#6b5f58">${esc(STATUS[p.status] || p.status)}</span></td>
      <td style="padding:8px 0;border-bottom:1px solid #eee;vertical-align:top;font-size:13px"><div style="color:#74181B;font-weight:600">${esc(kindLabel(p.caption, p))}</div>
        <div style="color:#444">${esc((p.caption || "").split("\n")[0])}</div>
        ${p.post_id ? `<div style="margin-top:4px"><b>+ Blog:</b> ${esc(p.blog_title || "")} · <a href="${esc(preview)}" style="color:#74181B">leer</a></div>` : ""}</td></tr>`);
  }
  const first = posts[0].post_date, last = posts[posts.length - 1].post_date;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:680px;color:#212121">
    <h2 style="color:#74181B;margin:0 0 6px">Plan de publicaciones OcoaBay</h2>
    <p style="margin:0 0 6px">Instagram @ocoabayrd + Facebook OcoaBay · <b>${posts.length} días seguidos</b>, ${esc(fmt(first))} → ${esc(fmt(last))}, uno por día con una foto distinta de la carpeta de Drive, hasta que se acaben las fotos.</p>
    <ul style="margin:6px 0 14px;padding-left:18px;font-size:14px;line-height:1.5">
      <li>Lunes a viernes 12:30 · cuenta regresiva al fin de semana (5, 4, 3, 2 días, mañana)</li>
      <li>Sábado, domingo y feriados 09:00 · "Hoy · ¿Todavía sin planes? Estás a tiempo"</li>
      <li>Cada jueves: artículo nuevo en ocoabay.com/blog (${blogs} en total) + foto con la lata de KiBay</li>
      <li>Carrusel de 4: foto real + 3 tarjetas vino/dorado. Siempre: visita al viñedo + KiBay Espumante</li>
      <li>Aprobación: cada viernes 10:00 llega el correo con la semana siguiente; lo que no se aprueba no se publica</li>
    </ul>
    <table style="width:100%;border-collapse:collapse">${rows.join("")}</table>
    <p style="font-size:12px;color:#888;margin-top:18px">Detalle y cambios: <a href="${SITE}/admin/" style="color:#74181B">ocoabay.com/admin → Social</a>.</p></div>`;
  const r = await sendEmail(env, { to, subject: `OcoaBay · plan de publicaciones ${posts.length} días (${ymd(first)} → ${ymd(last)})`, html });
  return { sent: true, to, posts: posts.length, blogs, result: r };
}
