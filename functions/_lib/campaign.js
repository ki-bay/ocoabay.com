// Email campaign sending in daily batches (first use: "Brindis de Equipo" email 1, 13–15 Nov 2026).
// campaign_sends holds one row per recipient with the DR date of its batch; the hourly campaign-send
// job (10:00–20:00 DR) sends due rows, up to 100 per run in one Brevo call. Everyone who unsubscribes (email_unsubscribes) is
// skipped by every later batch and campaign.
import { campaignEmail } from "./corporate-emails.js";

const SITE = "https://ocoabay.com";

export async function ensureCampaignTables(sql) {
  await sql`create table if not exists campaign_sends (
    id bigserial primary key,
    campaign text not null,
    email text not null,
    company text,
    audience text,
    batch_date date not null,
    status text not null default 'pending',
    sent_at timestamptz,
    error text,
    unique (campaign, email)
  )`;
  await sql`create table if not exists email_unsubscribes (email text primary key, created_at timestamptz not null default now(), source text)`;
}

async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
export const unsubSig = (env, email) => hmac(env.ADMIN_TOKEN || "", "unsubscribe:" + email.toLowerCase());
export const unsubUrl = async (env, email) => `${SITE}/api/unsubscribe?e=${encodeURIComponent(email.toLowerCase())}&sig=${await unsubSig(env, email)}`;

// Campaign key "brindis-e<n>" -> corporate email n. Greeting and unsubscribe link are Brevo template
// params, so one API call carries a whole batch (each recipient gets their own version).
function render(campaign) {
  const n = +(/^brindis-e(\d)$/.exec(campaign) || [])[1];
  return campaignEmail(n, { greeting: "{{ params.greeting }}", unsubscribe: "{{ params.unsub }}" });
}

// Sends up to `limit` due rows (batch_date <= today DR) of one campaign in a single Brevo call
// (messageVersions), within the daily cap. ~7 subrequests per run whatever the batch size, so it can
// share a cron tick with other jobs. dry: count only.
export async function sendDueBatch(env, sql, { limit = 100, dry = false } = {}) {
  await ensureCampaignTables(sql);
  const today = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10); // DR = UTC-4, no DST
  await sql`update campaign_sends s set status = 'skipped', error = 'unsubscribed'
    where s.status = 'pending' and exists (select 1 from email_unsubscribes u where u.email = lower(s.email))`;
  // Brevo free plan = 300 emails/day for everything (orders, bookings, quotes too): campaigns stop at
  // CAMPAIGN_DAILY_CAP (default 220; CCs and BCCs count too) per DR day and continue the next day.
  const cap = +(env.CAMPAIGN_DAILY_CAP || 220);
  const [{ n: sentToday }] = await sql`select count(*)::int n from campaign_sends where sent_at >= (${today}::date + interval '4 hours')`;
  const take = Math.min(limit, Math.max(0, cap - sentToday));
  if (dry) {
    const [{ n }] = await sql`select count(*)::int n from campaign_sends where status = 'pending' and batch_date <= ${today}`;
    return { due: n, today, sentToday, cap, thisRun: Math.min(n, take) };
  }
  if (!take) return { today, sent: 0, sentToday, cap, action: "daily cap reached or nothing due" };
  const [next] = await sql`select campaign from campaign_sends where status = 'pending' and batch_date <= ${today} order by batch_date, id limit 1`;
  if (!next) return { today, sent: 0, sentToday, cap, action: "nothing due" };
  // Claim the batch in one statement so an overlapping run can never send a row twice.
  const rows = await sql`update campaign_sends set status = 'sending' where id in (
      select id from campaign_sends where status = 'pending' and campaign = ${next.campaign} and batch_date <= ${today} order by batch_date, id limit ${take}
    ) returning *`;
  if (!rows.length) return { today, sent: 0, sentToday, cap };
  const versions = [];
  for (const row of rows) versions.push({
    to: [{ email: row.email }],
    params: { greeting: row.company ? `Estimado equipo de ${row.company}:` : "Hola,", unsub: await unsubUrl(env, row.email) },
  });
  const { subject, html } = render(next.campaign);
  const ids = rows.map((r) => r.id);
  if (!env.BREVO_API_KEY) {
    await sql`update campaign_sends set status = 'pending' where id = any(${ids})`;
    return { today, sent: 0, error: "no BREVO_API_KEY" };
  }
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "OcoaBay", email: env.EMAIL_FROM || "cs@ocoabay.com" }, replyTo: { email: "info@ocoabay.com" },
      subject, htmlContent: html, messageVersions: versions, tags: [next.campaign],
    }),
  });
  if (!r.ok) {
    const err = (await r.text()).slice(0, 500);
    await sql`update campaign_sends set status = 'failed', error = ${err} where id = any(${ids})`;
    return { today, sent: 0, failed: ids.length, error: err };
  }
  await sql`update campaign_sends set status = 'sent', sent_at = now(), error = null where id = any(${ids})`;
  return { today, campaign: next.campaign, sent: ids.length, sentToday: sentToday + ids.length, cap };
}
