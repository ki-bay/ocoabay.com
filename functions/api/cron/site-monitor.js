// Website uptime monitor. Call on a schedule with: Authorization: Bearer <ADMIN_TOKEN>.
//
// Added 2026-10-19 after ocoabay.com was silently down for ~11 weeks (proxied WP Engine records ->
// Cloudflare Error 1000) and nobody was told. Each run checks, from the outside:
//   1. public DNS (Cloudflare DNS-over-HTTPS) still resolves the domain, and
//   2. each URL returns HTTP 200 with the real page (not a Cloudflare 1xxx/5xx error page).
// Alerts go to MONITOR_EMAILS (comma-separated) after DOWN_AFTER consecutive failures (no alerts for
// a single blip), a reminder every REMIND_HOURS while still down, and one "recovered" email.
// ?simulate=down (admin only) sends a clearly-marked TEST alert without touching the stored state.
import { neon } from "@neondatabase/serverless";
import { authedAdmin } from "../../_lib/auth.js";
import { sendEmail } from "../../_lib/email.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const DEFAULT_EMAILS = "info@babulashots.pl,homekrypto@gmail.com";
const DOWN_AFTER = 2;        // consecutive failed runs (15 min apart) before alerting
const REMIND_HOURS = 6;
const CHECKS = [
  { name: "ocoabay.com", url: "https://ocoabay.com/inicio/" },
  { name: "www.ocoabay.com", url: "https://www.ocoabay.com/inicio/" },
];
const DOMAIN = "ocoabay.com";

async function checkDns() {
  try {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${DOMAIN}&type=A`, { headers: { accept: "application/dns-json" } });
    const d = await r.json();
    const ips = (d.Answer || []).filter((a) => a.type === 1).map((a) => a.data);
    return ips.length ? { ok: true, detail: ips.join(", ") } : { ok: false, detail: `no A records (DNS status ${d.Status})` };
  } catch (e) { return { ok: false, detail: "DNS lookup failed: " + e.message }; }
}

// Page checks go through the ocoabay-monitor Worker (service binding): this Worker serves
// ocoabay.com itself and Cloudflare answers a Worker fetching its own custom domain with 522.
async function checkUrl(env, url) {
  if (env.MONITOR) {
    try {
      const r = await env.MONITOR.fetch("https://monitor/check?url=" + encodeURIComponent(url));
      const d = await r.json();
      if (d.error && !d.status) return { ok: false, detail: d.error };
      if (d.status !== 200) return { ok: false, detail: `HTTP ${d.status}${d.cfError ? " — Cloudflare error " + d.cfError : ""}` };
      if (d.cfError) return { ok: false, detail: "Cloudflare error page: " + d.cfError };
      if (!d.mentionsOcoabay || d.bytes < 2000) return { ok: false, detail: `HTTP 200 but unexpected page (${d.bytes} bytes)` };
      return { ok: true, detail: `HTTP 200, ${d.bytes} bytes, ${d.ms} ms` };
    } catch (e) { return { ok: false, detail: "monitor probe failed: " + e.message }; }
  }
  return checkUrlDirect(url);
}

async function checkUrlDirect(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url + (url.includes("?") ? "&" : "?") + "monitor=" + Date.now(), {
      redirect: "follow", signal: ctl.signal, headers: { "user-agent": "OcoaBay-SiteMonitor/1.0", "cache-control": "no-cache" },
    });
    const body = await r.text();
    const cfError = body.match(/error code: (\d{3,4})|<title>([^<]*\|\s*Cloudflare)<\/title>/i);
    if (r.status !== 200) return { ok: false, detail: `HTTP ${r.status}${cfError ? " — " + (cfError[1] ? "Cloudflare error " + cfError[1] : cfError[2]) : ""}` };
    if (cfError) return { ok: false, detail: "Cloudflare error page: " + (cfError[1] || cfError[2]) };
    if (!/ocoabay/i.test(body) || body.length < 2000) return { ok: false, detail: `HTTP 200 but unexpected page (${body.length} bytes)` };
    return { ok: true, detail: `HTTP 200, ${body.length} bytes` };
  } catch (e) {
    return { ok: false, detail: e.name === "AbortError" ? "timeout after 20 s" : "fetch failed: " + e.message };
  } finally { clearTimeout(timer); }
}

function fmtDR(d) {
  return new Intl.DateTimeFormat("es-DO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(d));
}

function alertHtml(kind, results, since) {
  const rows = results.map((r) =>
    `<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">${r.name}</td>` +
    `<td style="padding:6px 10px;border-bottom:1px solid #eee;color:${r.ok ? "#1d7a3a" : "#b3261e"};font-weight:600">${r.ok ? "OK" : "FAIL"}</td>` +
    `<td style="padding:6px 10px;border-bottom:1px solid #eee;color:#555">${String(r.detail).replace(/</g, "&lt;")}</td></tr>`).join("");
  const head = kind === "recovered"
    ? `<h2 style="color:#1d7a3a">✅ ocoabay.com is back online</h2><p>Down since ${fmtDR(since)} (DR time), recovered ${fmtDR(Date.now())}.</p>`
    : `<h2 style="color:#b3261e">⚠️ ocoabay.com is DOWN</h2><p>Failing since ${fmtDR(since)} (DR time). Checked every 15 minutes.</p>` +
      `<p style="color:#555">First places to look: Cloudflare dashboard → ocoabay.com → DNS (records for <b>ocoabay.com</b> and <b>www</b> must exist and belong to the <b>ocoabay</b> Worker), then Workers &amp; Pages → ocoabay → Custom domains.</p>`;
  return `<div style="font-family:system-ui,sans-serif;max-width:620px;color:#222">${head}
    <table style="border-collapse:collapse;width:100%;font-size:14px">${rows}</table>
    <p style="color:#888;font-size:12px;margin-top:18px">Automatic message from the OcoaBay site monitor (Cloudflare Worker "ocoabay", job site-monitor).</p></div>`;
}

async function notify(env, subject, html) {
  const to = (env.MONITOR_EMAILS || DEFAULT_EMAILS).split(",").map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const addr of to) out.push({ to: addr, ...(await sendEmail(env, { to: addr, subject, html })) });
  return out;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  const url = new URL(request.url);

  const dns = await checkDns();
  const pages = await Promise.all(CHECKS.map(async (c) => ({ name: c.name, ...(await checkUrl(env, c.url)) })));
  const results = [{ name: "DNS " + DOMAIN, ...dns }, ...pages];
  const up = results.every((r) => r.ok);

  if (url.searchParams.get("simulate") === "down") {
    const fake = results.map((r) => ({ ...r }));
    const sent = await notify(env, "[TEST] ocoabay.com monitor — alert test (site is actually " + (up ? "UP" : "DOWN") + ")",
      alertHtml("down", fake, Date.now()).replace("⚠️ ocoabay.com is DOWN", "🧪 TEST ALERT — this is what a downtime email looks like"));
    return json({ ok: true, simulated: true, up, results, sent });
  }

  const sql = neon(env.DATABASE_URL);
  await sql`create table if not exists site_monitor (
    site text primary key, up boolean not null default true, fails int not null default 0,
    down_since timestamptz, alerted_at timestamptz, checked_at timestamptz, detail text)`;
  const [prev] = await sql`select * from site_monitor where site = ${DOMAIN}`;
  const state = prev || { up: true, fails: 0, down_since: null, alerted_at: null };
  const detail = results.map((r) => `${r.name}: ${r.ok ? "OK" : r.detail}`).join(" | ").slice(0, 900);
  let action = "none", sent = null;

  if (up) {
    if (state.alerted_at) {           // we had told people it was down -> tell them it's back
      sent = await notify(env, "✅ ocoabay.com is back online", alertHtml("recovered", results, state.down_since || Date.now()));
      action = "recovered";
    }
    await sql`insert into site_monitor (site, up, fails, down_since, alerted_at, checked_at, detail)
      values (${DOMAIN}, true, 0, null, null, now(), ${detail})
      on conflict (site) do update set up = true, fails = 0, down_since = null, alerted_at = null, checked_at = now(), detail = excluded.detail`;
  } else {
    const fails = (state.fails || 0) + 1;
    const downSince = state.down_since || new Date().toISOString();
    let alertedAt = state.alerted_at;
    const remindDue = alertedAt && Date.now() - new Date(alertedAt).getTime() > REMIND_HOURS * 3600e3;
    if (fails >= DOWN_AFTER && (!alertedAt || remindDue)) {
      sent = await notify(env, (alertedAt ? "⚠️ STILL DOWN: " : "⚠️ DOWN: ") + "ocoabay.com is not reachable", alertHtml("down", results, downSince));
      alertedAt = new Date().toISOString();
      action = remindDue ? "reminder" : "alert";
    }
    await sql`insert into site_monitor (site, up, fails, down_since, alerted_at, checked_at, detail)
      values (${DOMAIN}, false, ${fails}, ${downSince}, ${alertedAt}, now(), ${detail})
      on conflict (site) do update set up = false, fails = ${fails}, down_since = ${downSince}, alerted_at = ${alertedAt}, checked_at = now(), detail = excluded.detail`;
  }
  // ok:true even when the site is down — the JOB worked; site status is in `up`/`action`.
  return json({ ok: true, up, action, results, sent });
}
