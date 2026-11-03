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
