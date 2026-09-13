// OcoaBay Worker entry point.
//
// Wraps the compiled Pages Functions bundle (dist-worker/index.js, produced by `npm run build:worker`)
// and adds the scheduled() handler so the cron jobs run INSIDE this Worker. Until 2026-09 they lived
// in a separate `ocoabay-cron` Worker that called these endpoints over HTTP with its own copy of
// ADMIN_TOKEN and swallowed every error — when the tokens drifted apart, every job silently stopped
// for weeks (FX rate frozen at 2026-07-30). One Worker, one token, every run logged to cron_runs.
import app from "../dist-worker/index.js";
import { neon } from "@neondatabase/serverless";
import { SCHEDULES, ensureCronRuns, recordCronRun } from "../functions/_lib/cron-runs.js";

let cronTableReady = false;

async function runJob(env, ctx, sql, job) {
  const base = (env.PUBLIC_URL || "https://ocoabay.com").replace(/\/$/, "");
  const t0 = Date.now();
  let ok = false, status = 0, detail = "";
  try {
    // In-process call to the same handler the HTTP endpoint uses (no network hop, same auth).
    const req = new Request(`${base}/api/cron/${job}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}`, "User-Agent": "ocoabay-cron/internal" },
    });
    const res = await app.fetch(req, env, ctx);
    status = res.status;
    const text = await res.text();
    let body = null; try { body = JSON.parse(text); } catch { /* non-JSON */ }
    ok = res.ok && !(body && body.ok === false) && !(body && body.error);
    detail = text.slice(0, 1000);
  } catch (e) {
    ok = false; detail = `exception: ${e.message}`;
  }
  const ms = Date.now() - t0;
  try { await recordCronRun(sql, { job, ok, status, ms, detail }); } catch (e) { console.log("cron_runs insert failed:", e.message); }
  console.log(`[cron] ${job} ${ok ? "ok" : "FAIL"} status=${status} ${ms}ms ${ok ? "" : detail.slice(0, 200)}`);
  return ok;
}

export default {
  fetch: (request, env, ctx) => app.fetch(request, env, ctx),

  async scheduled(event, env, ctx) {
    const jobs = SCHEDULES[event.cron];
    if (!jobs) { console.log("[cron] no jobs mapped for", event.cron); return; }
    if (!env.ADMIN_TOKEN || !env.DATABASE_URL) { console.log("[cron] ADMIN_TOKEN/DATABASE_URL missing — cannot run"); return; }
    const sql = neon(env.DATABASE_URL);
    if (!cronTableReady) { try { await ensureCronRuns(sql); cronTableReady = true; } catch (e) { console.log("ensureCronRuns:", e.message); } }
    // Sequential on purpose: the daily batch shares the DB and the ops report should see the
    // results of generate-slots / fx-update / balance-due from the same run.
    const work = (async () => { for (const job of jobs) await runJob(env, ctx, sql, job); })();
    ctx.waitUntil(work);
    await work;
  },
};
