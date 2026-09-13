// OcoaBay Worker entry point.
//
// Wraps the compiled Pages Functions bundle (dist-worker/index.js, produced by `npm run build:worker`)
// and adds the scheduled() handler so the cron jobs run INSIDE this Worker. Until 2026-09 they lived
// in a separate `ocoabay-cron` Worker that called these endpoints over HTTP with its own copy of
// ADMIN_TOKEN and swallowed every error — when the tokens drifted apart, every job silently stopped
// for weeks (FX rate frozen at 2026-07-30). One Worker, one token, every run logged to cron_runs.
import app from "../dist-worker/index.js";
import { neon } from "@neondatabase/serverless";
import PostalMime from "postal-mime";
import { SCHEDULES, ensureCronRuns, recordCronRun } from "../functions/_lib/cron-runs.js";
import { handleInbound } from "../functions/_lib/channels.js";
import { sendEmail } from "../functions/_lib/email.js";

let cronTableReady = false;

// ---------------------------------------------------------------------------------------------
// Inbound email (Cloudflare Email Routing -> this Worker). Enable in the dashboard:
//   ocoabay.com zone -> Email -> Email Routing -> route cs@ocoabay.com -> "Send to a Worker: ocoabay".
// Every message is (1) forwarded untouched to the human mailbox in CS_FORWARD_TO (if set), so
// nothing is ever lost, and (2) answered by the same AI agent that runs web chat / WhatsApp /
// Instagram, threaded into the same `conversations` table under channel "email". Auto-replies,
// bulk mail and our own outbound addresses are ignored to prevent reply loops.
// ---------------------------------------------------------------------------------------------
const NOREPLY_RE = /(^|[.\-_])(no-?reply|noreply|donotreply|mailer-daemon|postmaster|bounce)/i;

async function handleEmail(message, env, ctx) {
  const from = (message.from || "").trim().toLowerCase();
  const h = (name) => message.headers.get(name) || "";

  // 1. Always keep a human copy first (forward must be called before the message is consumed).
  if (env.CS_FORWARD_TO && env.CS_FORWARD_TO.toLowerCase() !== from) {
    try { await message.forward(env.CS_FORWARD_TO); } catch (e) { console.log("[email] forward failed:", e.message); }
  }

  // 2. Loop / noise guards.
  const ours = [env.EMAIL_FROM, env.CS_EMAIL, env.CS_FORWARD_TO].filter(Boolean).map((s) => (s.match(/<([^>]+)>/) || [null, s])[1].toLowerCase());
  if (!from || ours.includes(from) || NOREPLY_RE.test(from)) return;
  if (/auto-(generated|replied|notified)/i.test(h("Auto-Submitted")) || /bulk|junk|list/i.test(h("Precedence")) || h("X-Autoreply") || h("List-Unsubscribe")) return;
  if (!env.DATABASE_URL || !env.ANTHROPIC_API_KEY) { console.log("[email] agent not configured, forwarded only"); return; }

  // 3. Parse the MIME message (text preferred; fall back to stripped HTML).
  let parsed;
  try { parsed = await new PostalMime().parse(message.raw); } catch (e) { console.log("[email] parse failed:", e.message); return; }
  let text = (parsed.text || "").trim();
  if (!text && parsed.html) text = parsed.html.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  // Drop quoted history from replies so the agent sees only the new message.
  text = text.split(/\r?\n(?:On .{5,120} wrote:|El .{5,120} escribió:|-{2,}\s*Original Message|From: .+)\r?\n/i)[0].trim().slice(0, 4000);
  if (!text) return;
  const subject = (parsed.subject || "").trim();
  const name = parsed.from && parsed.from.name ? parsed.from.name : null;

  // 4. Same agent, same conversation store as every other channel; reply by email.
  const sql = neon(env.DATABASE_URL);
  const out = await handleInbound(env, sql, { channel: "email", externalId: from, text: subject ? `${subject}\n\n${text}` : text, name });
  if (!out || !out.reply) return;
  const replySubject = /^re:/i.test(subject) ? subject : `Re: ${subject || "Your OcoaBay enquiry / Tu consulta OcoaBay"}`;
  await sendEmail(env, {
    to: from,
    subject: replySubject,
    html: `<div style="font-family:Georgia,serif;max-width:560px;color:#2b1a12">${out.reply.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</div>`,
  });
}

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
    // Hard cap per job so one slow external call (Brevo, Odoo, Meta) can never leave a run
    // unrecorded — a timeout is written to cron_runs like any other failure.
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("job timeout after 120s")), 120000));
    const res = await Promise.race([app.fetch(req, env, ctx), timeout]);
    status = res.status;
    const text = await Promise.race([res.text(), timeout]);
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

  async email(message, env, ctx) {
    try { await handleEmail(message, env, ctx); }
    catch (e) { console.log("[email] error:", e.message); }   // never bounce customer mail because the agent failed
  },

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
