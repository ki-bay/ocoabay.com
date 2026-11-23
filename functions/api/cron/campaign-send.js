// Hourly: sends due campaign emails (campaign_sends) between 10:00 and 20:00 DR, up to 100 per run.
// Manual (admin token): ?now=1 ignores the 10:00 rule, ?dry=1 only counts what is due, ?limit=n caps the run.
import { neon } from "@neondatabase/serverless";
import { authedAdmin } from "../../_lib/auth.js";
import { sendDueBatch } from "../../_lib/campaign.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export async function onRequest({ request, env }) {
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  const url = new URL(request.url);
  const drHour = new Date(Date.now() - 4 * 3600e3).getUTCHours(); // DR = UTC-4, no DST
  const dry = url.searchParams.get("dry") === "1";
  if (!dry && !url.searchParams.get("now") && (drHour < 10 || drHour >= 20)) return json({ ok: true, action: "outside 10:00–20:00 DR" });
  const limit = Math.min(100, Math.max(1, +url.searchParams.get("limit") || 100));
  return json({ ok: true, ...(await sendDueBatch(env, neon(env.DATABASE_URL), { dry, limit })) });
}
