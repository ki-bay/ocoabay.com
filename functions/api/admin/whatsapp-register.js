// One-time setup: (a) look up phone numbers under a WABA, (b) register a phone number for Cloud API sending.
// Authorization: Bearer <ADMIN_TOKEN>.
//   GET  ?waba_id=...                 -> lists phone numbers under that WABA (id, display_number, verified_name, status)
//   POST { pin, phone_id? }           -> registers phone_id (or env.WHATSAPP_PHONE_ID if omitted) with the given PIN
// Delete this file once registration succeeds — it's not part of normal runtime operation.
import { authedAdmin } from "../../_lib/auth.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export async function onRequestGet({ request, env }) {
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  if (!env.WHATSAPP_TOKEN) return json({ error: "WHATSAPP_TOKEN not configured" }, 400);
  const wabaId = new URL(request.url).searchParams.get("waba_id");
  if (!wabaId) return json({ error: "waba_id query param required" }, 400);
  const r = await fetch(`https://graph.facebook.com/v21.0/${wabaId}/phone_numbers`, {
    headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}` },
  });
  const data = await r.json().catch(() => ({}));
  return json({ ok: r.ok, status: r.status, data });
}

async function graphPost(env, path, body) {
  const r = await fetch(`https://graph.facebook.com/v21.0${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data };
}

export async function onRequestPost({ request, env }) {
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  if (!env.WHATSAPP_TOKEN) return json({ error: "WhatsApp not configured" }, 400);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad body" }, 400); }
  const { action, pin, code, phone_id, code_method, waba_id, cc, phone_number, verified_name } = body;

  // Add a brand-new phone number to a WABA (before it has its own phone_number_id).
  if (action === "add_number") {
    if (!waba_id || !cc || !phone_number) return json({ error: "waba_id, cc, phone_number required" }, 400);
    const result = await graphPost(env, `/${waba_id}/phone_numbers`, { cc, phone_number, verified_name: verified_name || "OcoaBay" });
    return json(result);
  }

  const phoneId = phone_id || env.WHATSAPP_PHONE_ID;
  if (!phoneId) return json({ error: "no phone_id given and WHATSAPP_PHONE_ID not set" }, 400);

  // Step 1: ask Meta to send an SMS/voice OTP to the number (required before /register if NOT_VERIFIED).
  if (action === "request_code") {
    const result = await graphPost(env, `/${phoneId}/request_code`, { code_method: code_method || "SMS", language: "en_US" });
    return json({ ...result, phone_id_used: phoneId });
  }
  // Step 2: submit the code Meta sent.
  if (action === "verify_code") {
    if (!/^\d+$/.test(code || "")) return json({ error: "code required" }, 400);
    const result = await graphPost(env, `/${phoneId}/verify_code`, { code });
    return json({ ...result, phone_id_used: phoneId });
  }
  // Step 3 (default): register the number for Cloud API sending with the 2-step PIN.
  if (!/^\d{6}$/.test(pin || "")) return json({ error: "pin must be 6 digits" }, 400);
  const result = await graphPost(env, `/${phoneId}/register`, { messaging_product: "whatsapp", pin });
  return json({ ...result, phone_id_used: phoneId });
}
