// Every 15 min: (1) publishes approved blog articles whose publish_at has passed, (2) posts the due,
// approved daily carousel to Instagram + Facebook, (3) marks due posts nobody approved as skipped.
// Call with Authorization: Bearer <ADMIN_TOKEN>. ?dry=1 reports what would happen without posting.
import { neon } from "@neondatabase/serverless";
import { authedAdmin } from "../../_lib/auth.js";
import { sendEmail } from "../../_lib/email.js";
import { publishInstagram, publishFacebook } from "../../_lib/social-publish.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const LATE_LIMIT_H = 6; // a post more than 6 h past its time is not sent late (it would read wrong: "Hoy, sábado" on Sunday)

export async function onRequest({ request, env }) {
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  const dry = new URL(request.url).searchParams.get("dry") === "1";
  const sql = neon(env.DATABASE_URL);
  const out = { ok: true, blog: [], posted: [], skipped: [], failed: [] };

  // 1. Blog articles.
  const articles = dry ? await sql`select id from blog_posts where status = 'approved' and publish_at <= now()`
    : await sql`update blog_posts set status = 'published', published_at = now(), updated_at = now()
        where status = 'approved' and publish_at <= now() returning id`;
  out.blog = articles.map((a) => a.id);

  // 2. Not approved in time -> skipped (never posted late without a human decision).
  const stale = dry ? await sql`select id from social_posts where kind = 'daily' and status = 'pending' and scheduled_at <= now()`
    : await sql`update social_posts set status = 'skipped', error = 'not approved before its time', updated_at = now()
        where kind = 'daily' and status = 'pending' and scheduled_at <= now() returning id`;
  out.skipped = stale.map((s) => s.id);

  // 3. One due post per run, claimed atomically so overlapping runs can't double-post.
  const [due] = await sql`select id from social_posts where kind = 'daily' and status = 'approved'
    and scheduled_at <= now() order by scheduled_at limit 1`;
  if (!due) return json(out);
  if (dry) { out.posted.push({ id: due.id, dry: true }); return json(out); }
  const [p] = await sql`update social_posts set status = 'publishing', updated_at = now()
    where id = ${due.id} and status = 'approved' returning *`;
  if (!p) return json(out);
  if (Date.now() - new Date(p.scheduled_at).getTime() > LATE_LIMIT_H * 3600e3) {
    const why = `more than ${LATE_LIMIT_H} h late`;
    await sql`update social_posts set status = 'missed', error = ${why}, updated_at = now() where id = ${p.id}`;
    out.skipped.push(p.id);
    return json(out);
  }

  const errors = [];
  let ig = null, fb = null;
  if (!p.ig_media_id) {
    try { ig = await publishInstagram(env, { slides: p.slides, caption: p.caption }); }
    catch (e) { errors.push("Instagram: " + e.message); }
  }
  if (!p.fb_post_id) {
    try { fb = await publishFacebook(env, { slides: p.slides, text: p.fb_text || p.caption }); }
    catch (e) { errors.push("Facebook: " + e.message); }
    if (fb && fb.skipped) { errors.push(fb.skipped); fb = null; }
  }
  const igOk = !!(p.ig_media_id || ig);
  const status = igOk ? "published" : "failed";
  await sql`update social_posts set status = ${status},
    ig_media_id = coalesce(${ig && ig.id}, ig_media_id), ig_permalink = coalesce(${ig && ig.permalink}, ig_permalink),
    fb_post_id = coalesce(${fb && fb.id}, fb_post_id), fb_permalink = coalesce(${fb && fb.permalink}, fb_permalink),
    error = ${errors.join(" | ") || null}, updated_at = now() where id = ${p.id}`;
  (igOk ? out.posted : out.failed).push({ id: p.id, date: p.post_date, ig: ig && ig.permalink, fb: fb && fb.permalink, errors });

  // A real failure (not just "Facebook token pending") is emailed to the approver right away.
  const real = errors.filter((e) => !/waiting for a token/.test(e));
  if (real.length) {
    const to = env.SOCIAL_APPROVER || "info@babulashots.pl";
    try {
      await sendEmail(env, { to, subject: `⚠️ OcoaBay post ${new Date(p.post_date).toISOString().slice(0, 10)} — ${igOk ? "Facebook" : "Instagram"} failed`,
        html: `<p>The scheduled OcoaBay post could not be completed:</p><ul>${real.map((e) => `<li>${String(e).replace(/</g, "&lt;")}</li>`).join("")}</ul>` +
          `<p>${igOk ? "Instagram was posted" + (ig && ig.permalink ? `: <a href="${ig.permalink}">${ig.permalink}</a>` : ".") : "Nothing was posted."}</p>` +
          `<p>Open <a href="https://ocoabay.com/admin/">ocoabay.com/admin</a> → Social to retry or skip.</p>` });
    } catch (_) {}
  }
  out.ok = igOk;
  return json(out);
}
