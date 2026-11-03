// "Connect with Facebook" — the Meta login + permission-grant flow, shown in the admin Conversations tab.
//   POST /api/admin/meta-connect          (Bearer ADMIN_TOKEN) -> { url } of the Facebook login dialog
//   GET  /api/admin/meta-connect?code&state  Facebook's redirect back -> records the grant, back to /admin
//
// Added for Meta App Review (rejected 26 Sept 2026: the screencast must show "the complete Meta login
// flow" and "a user granting app access"). A business admin logs in with Facebook and approves the
// permissions; we record who connected which Page / Instagram account and which permissions were
// granted. Messages are still sent with the system user token (server-to-server) — the user token from
// this flow is only used here to read the grant and is never stored.
import { neon } from "@neondatabase/serverless";
import { authedAdmin } from "../../_lib/auth.js";

const G = "https://graph.facebook.com/v21.0";
const APP_ID = "1054467597063400"; // Meta app "chat ocoabay"
export const META_SCOPES = ["pages_show_list", "pages_manage_metadata", "pages_messaging", "instagram_basic", "instagram_manage_messages"];
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const redirectUri = (request) => new URL(request.url).origin + "/api/admin/meta-connect";
const backToAdmin = (request, params) =>
  Response.redirect(new URL(request.url).origin + "/admin/?" + new URLSearchParams(params), 302);

async function ensureTables(sql) {
  await sql`create table if not exists meta_oauth_states (state text primary key, created_at timestamptz not null default now())`;
  await sql`create table if not exists meta_connections (
    id serial primary key, at timestamptz not null default now(), fb_user_id text, fb_user_name text,
    granted text[], declined text[], pages jsonb)`;
}

export async function onRequestPost({ request, env }) {
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  const sql = neon(env.DATABASE_URL);
  await ensureTables(sql);
  const state = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
  await sql`delete from meta_oauth_states where created_at < now() - interval '1 hour'`;
  await sql`insert into meta_oauth_states (state) values (${state})`;
  const q = new URLSearchParams({ client_id: APP_ID, redirect_uri: redirectUri(request), state, response_type: "code" });
  // Facebook Login for Business apps use a configuration id instead of a scope list.
  if (env.META_LOGIN_CONFIG_ID) q.set("config_id", env.META_LOGIN_CONFIG_ID);
  else { q.set("scope", META_SCOPES.join(",")); q.set("auth_type", "rerequest"); }
  return json({ url: "https://www.facebook.com/v21.0/dialog/oauth?" + q });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) return backToAdmin(request, { meta: "cancelled" });
  if (!code || !state) return backToAdmin(request, { meta: "error", reason: "Missing code from Facebook" });

  const sql = neon(env.DATABASE_URL);
  await ensureTables(sql);
  // One-time state, created by an authenticated admin within the last 15 minutes (CSRF protection).
  const used = await sql`delete from meta_oauth_states where state = ${state} and created_at > now() - interval '15 minutes' returning state`;
  if (!used.length) return backToAdmin(request, { meta: "error", reason: "Login link expired — click Connect with Facebook again" });

  try {
    const t = await fetch(`${G}/oauth/access_token?` + new URLSearchParams({
      client_id: APP_ID, client_secret: env.META_APP_SECRET, redirect_uri: redirectUri(request), code,
    })).then((r) => r.json());
    if (!t.access_token) throw new Error((t.error && t.error.message) || "token exchange failed");
    const auth = { headers: { Authorization: "Bearer " + t.access_token } };
    const [me, perms, accounts] = await Promise.all([
      fetch(`${G}/me?fields=id,name`, auth).then((r) => r.json()),
      fetch(`${G}/me/permissions`, auth).then((r) => r.json()),
      fetch(`${G}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}`, auth).then((r) => r.json()),
    ]);
    // pages_manage_metadata: read which webhook fields this app is subscribed to on each Page
    // (how customer DMs reach our server). Page tokens are used only for this call, never stored.
    const webhooks = {};
    await Promise.all((accounts.data || []).filter((p) => p.access_token).map(async (p) => {
      const sub = await fetch(`${G}/${p.id}/subscribed_apps`, { headers: { Authorization: "Bearer " + p.access_token } }).then((r) => r.json()).catch(() => ({}));
      const mine = (sub.data || []).find((a) => a.id === APP_ID);
      webhooks[p.id] = sub.error ? { error: sub.error.message } : { subscribed: !!mine, fields: (mine && mine.subscribed_fields) || [] };
    }));
    const granted = (perms.data || []).filter((p) => p.status === "granted").map((p) => p.permission);
    const declined = (perms.data || []).filter((p) => p.status !== "granted").map((p) => p.permission);
    const pages = (accounts.data || []).map((p) => ({
      id: p.id, name: p.name, webhooks: webhooks[p.id] || null,
      instagram: p.instagram_business_account ? { id: p.instagram_business_account.id, username: p.instagram_business_account.username } : null,
    }));
    await sql`insert into meta_connections (fb_user_id, fb_user_name, granted, declined, pages)
      values (${me.id || null}, ${me.name || null}, ${granted}, ${declined}, ${JSON.stringify(pages)})`;
    return backToAdmin(request, { meta: "connected" });
  } catch (e) {
    console.log("[meta-connect]", e.message);
    return backToAdmin(request, { meta: "error", reason: e.message.slice(0, 160) });
  }
}
