// Cron job registry + run log. Shared by the Worker's scheduled() handler (worker/index.js), the
// /api/health endpoint and the ops report, so "is the automation alive?" has one source of truth.
//
// Every scheduled job writes one cron_runs row per execution (ok / status / ms / detail). Nothing is
// swallowed silently any more: a failing job shows up in /api/health (503) and in the daily ops report.

// Schedule -> jobs (Cloudflare cron strings, UTC; DR is UTC-4).
export const SCHEDULES = {
  "*/15 * * * *": ["holds-sweeper", "attendance-replay", "social-publish"],
  "2,12,22,32,42,52 * * * *": ["cs-digest"],   // every 10 min, offset from the :00/:15/:30/:45 ticks so it never coincides with other batches
  "0 * * * *": ["reminders", "abandoned", "odoo-sync", "social-weekly", "campaign-send"],   // campaign-send: ~7 subrequests (one Brevo call per batch)
  "30 6 * * *": ["generate-slots", "fx-update", "balance-due", "ops-report"],
};

// Expected cadence per job in minutes (used for staleness checks in /api/health).
export const JOB_INTERVAL_MIN = {
  "holds-sweeper": 15, "attendance-replay": 15, "social-publish": 15,
  "cs-digest": 10,
  "reminders": 60, "abandoned": 60, "odoo-sync": 60, "social-weekly": 60, "campaign-send": 60,
  "generate-slots": 1440, "fx-update": 1440, "balance-due": 1440, "ops-report": 1440,
};

export async function ensureCronRuns(sql) {
  await sql`create table if not exists cron_runs (
    id bigserial primary key,
    job text not null,
    ran_at timestamptz not null default now(),
    ok boolean not null,
    status int,
    ms int,
    detail text
  )`;
  await sql`create index if not exists cron_runs_job_time on cron_runs (job, ran_at desc)`;
}

export async function recordCronRun(sql, { job, ok, status, ms, detail }) {
  await sql`insert into cron_runs (job, ok, status, ms, detail)
    values (${job}, ${!!ok}, ${status ?? null}, ${ms ?? null}, ${(detail || "").slice(0, 1000)})`;
}

// Latest run per job. Returns [] if the table doesn't exist yet (first deploy, before any run).
export async function latestCronRuns(sql) {
  try {
    return await sql`select distinct on (job) job, ran_at, ok, status, ms, detail
      from cron_runs order by job, ran_at desc`;
  } catch (e) {
    if (/cron_runs/.test(e.message)) return [];
    throw e;
  }
}

// Failures in the last N hours, grouped by job. [] if the table doesn't exist yet.
export async function recentCronFailures(sql, hours = 24) {
  try {
    return await sql`select job, count(*)::int n, max(detail) last_detail
      from cron_runs where ok = false and ran_at > now() - make_interval(hours => ${hours})
      group by job order by job`;
  } catch (e) {
    if (/cron_runs/.test(e.message)) return [];
    throw e;
  }
}
