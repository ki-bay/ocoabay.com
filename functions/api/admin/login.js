// Admin magic-link login.
//   POST /api/admin/login { email } -> emails a one-time login link if the address is authorized
//   GET  /api/admin/login?token=... -> verifies the link, returns the ADMIN_TOKEN to store client-side
// The underlying auth for every other /api/admin/* endpoint is unchanged (still Bearer ADMIN_TOKEN) —
// this just adds a secure way to obtain that token instead of staff needing to know/paste it directly.
import { neon } from "@neondatabase/serverless";
import { sendEmail } from "../../_lib/email.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

function allowedEmails(env) {
  const raw = env.ADMIN_EMAILS || env.CS_EMAIL || "cs@ocoabay.com";
  return raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost({ request, env }) {
  try {
    const { email } = await request.json();
    const clean = (email || "").trim().toLowerCase();
    const sql = neon(env.DATABASE_URL);

    // Always respond the same way regardless of whether the address is authorized, so this
    // endpoint can't be used to enumerate valid admin emails.
    if (clean && allowedEmails(env).includes(clean)) {
      const token = randomToken();
      await sql`insert into admin_login_tokens (email, token, expires_at) values (${clean}, ${token}, now() + interval '15 minutes')`;
      const origin = new URL(request.url).origin;
      const link = `${origin}/admin/?login_token=${token}`;
      const html = `<p>Click below to sign in to the OcoaBay admin panel. This link expires in 15 minutes and can only be used once.</p>
        <p style="text-align:center;margin:24px 0"><a href="${link}" style="background:#74181B;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600">Sign in to Admin</a></p>
        <p style="font-size:12px;color:#7a7068">If you didn't request this, you can ignore this email.</p>`;
      await sendEmail(env, { to: clean, subject: "OcoaBay Admin — sign-in link", html: `<div style="font-family:'Barlow',-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto"><h2 style="color:#74181B">Admin sign-in</h2>${html}</div>` });
    }
    return json({ ok: true, message: "If that address is authorized, a sign-in link was sent." });
  } catch (e) { return json({ error: e.message }, 500); }
}

export async function onRequestGet({ request, env }) {
  try {
    const token = new URL(request.url).searchParams.get("token");
    if (!token) return json({ error: "token required" }, 400);
    const sql = neon(env.DATABASE_URL);
    const rows = await sql`select id, email from admin_login_tokens
      where token = ${token} and used_at is null and expires_at > now()`;
    if (!rows.length) return json({ error: "This link is invalid or has expired. Request a new one." }, 401);
    await sql`update admin_login_tokens set used_at = now() where id = ${rows[0].id}`;
    return json({ ok: true, admin_token: env.ADMIN_TOKEN, email: rows[0].email });
  } catch (e) { return json({ error: e.message }, 500); }
}
