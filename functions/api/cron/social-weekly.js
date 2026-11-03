// Hourly: on Friday from 10:00 DR, emails the approver next week's posts (Monday–Sunday) once —
// a Friday batch leaves the weekend to approve (Monday's post can be 09:00 on a holiday).
// Manual (admin token): ?from=YYYY-MM-DD&to=YYYY-MM-DD sends that range now (e.g. the first batch).
import { neon } from "@neondatabase/serverless";
import { authedAdmin } from "../../_lib/auth.js";
import { sendWeekDigest } from "../../_lib/social-digest.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export async function onRequest({ request, env }) {
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  const url = new URL(request.url);
  const sql = neon(env.DATABASE_URL);
  await sql`create table if not exists social_digests (week_from date primary key, week_to date not null, sent_at timestamptz not null default now(), detail text)`;
  if (url.searchParams.get("from")) {
    const from = url.searchParams.get("from"), to = url.searchParams.get("to") || from;
    return json({ ok: true, ...(await sendWeekDigest(env, sql, from, to)) });
  }
  const dr = new Date(Date.now() - 4 * 3600e3); // DR = UTC-4, no DST
  if (dr.getUTCDay() !== 5 || dr.getUTCHours() < 10) return json({ ok: true, action: "not Friday 10:00+ DR" });
  const from = new Date(dr.getTime() + 3 * 864e5).toISOString().slice(0, 10);
  const to = new Date(dr.getTime() + 9 * 864e5).toISOString().slice(0, 10);
  const [done] = await sql`select 1 from social_digests where week_from = ${from}`;
  if (done) return json({ ok: true, action: "already sent", from });
  const res = await sendWeekDigest(env, sql, from, to);
  if (res.sent) await sql`insert into social_digests (week_from, week_to, detail) values (${from}, ${to}, ${JSON.stringify(res).slice(0, 500)}) on conflict do nothing`;
  return json({ ok: true, ...res });
}
