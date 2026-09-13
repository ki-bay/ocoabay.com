// GET /api/health — the dead-man switch for the whole automation.
//
// Returns 200 {ok:true} only when: the database answers, the exchange rate is fresh, booking slots
// extend far enough into the future, and every scheduled job's LAST run succeeded within its
// expected cadence. Anything else -> 503 with a `problems` list. Point an external uptime monitor
// (e.g. UptimeRobot, every 5 min) at this URL and alert on non-200: a silent cron death, a dead DB,
// or a broken FX feed then pages a human instead of going unnoticed for weeks.
// Public, no secrets in the output.
import { neon } from "@neondatabase/serverless";
import { JOB_INTERVAL_MIN, latestCronRuns } from "../_lib/cron-runs.js";

const json = (d, s = 200) => new Response(JSON.stringify(d, null, 1), {
  status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const hours = (ms) => Math.round((ms / 36e5) * 10) / 10;

export async function onRequestGet({ env }) {
  const problems = [];
  const info = { checked_at: new Date().toISOString() };
  if (!env.DATABASE_URL) return json({ ok: false, problems: ["DATABASE_URL not set"] }, 503);
  const sql = neon(env.DATABASE_URL);

  // 1. database
  try { await sql`select 1`; info.db = "ok"; }
  catch (e) { return json({ ok: false, problems: [`database: ${e.message}`] }, 503); }

  // 2. FX rate freshness (daily job; allow 48h)
  try {
    const r = await sql`select rate, updated_at from fx_rates where pair = 'USD_DOP'`;
    if (!r.length) problems.push("fx: no USD_DOP rate stored");
    else {
      const age = Date.now() - new Date(r[0].updated_at).getTime();
      info.fx = { usd_dop: Number(r[0].rate), age_hours: hours(age) };
      if (age > 48 * 36e5) problems.push(`fx: rate is ${hours(age)}h old (fx-update not running?)`);
    }
  } catch (e) { problems.push(`fx: ${e.message}`); }

  // 3. bookable inventory horizon (generate-slots keeps 60 days ahead; alarm under 14)
  try {
    const r = await sql`select max(starts_at) last from availability_slots a
      join services s on s.id = a.service_id where s.slug = 'wine-tour' and a.status = 'open'`;
    const last = r[0] && r[0].last ? new Date(r[0].last) : null;
    const daysAhead = last ? Math.floor((last.getTime() - Date.now()) / 864e5) : 0;
    info.slots = { last_open_slot: last ? last.toISOString().slice(0, 10) : null, days_ahead: daysAhead };
    if (daysAhead < 14) problems.push(`slots: only ${daysAhead} days of availability left (generate-slots not running?)`);
  } catch (e) { problems.push(`slots: ${e.message}`); }

  // 4. every scheduled job: last run must be ok and not older than 2x its cadence (+30 min grace)
  try {
    const runs = await latestCronRuns(sql);
    const byJob = Object.fromEntries(runs.map((r) => [r.job, r]));
    info.cron = {};
    for (const [job, every] of Object.entries(JOB_INTERVAL_MIN)) {
      const r = byJob[job];
      if (!r) { info.cron[job] = "no run recorded yet"; continue; }   // fresh deploy: not an alarm yet
      const age = Date.now() - new Date(r.ran_at).getTime();
      info.cron[job] = { last_run: r.ran_at, ok: r.ok, age_hours: hours(age), status: r.status };
      if (!r.ok) problems.push(`cron ${job}: last run failed (status ${r.status}): ${(r.detail || "").slice(0, 120)}`);
      else if (age > (every * 2 + 30) * 6e4) problems.push(`cron ${job}: last success ${hours(age)}h ago (expected every ${every} min)`);
    }
    if (!runs.length) info.cron_note = "cron_runs is empty — scheduled() has not fired since this deploy";
  } catch (e) { problems.push(`cron: ${e.message}`); }

  info.ok = problems.length === 0;
  info.problems = problems;
  return json(info, info.ok ? 200 : 503);
}
