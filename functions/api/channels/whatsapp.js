// WhatsApp Cloud API webhook.
//   GET  -> Meta verification (hub.challenge)
//   POST -> inbound message -> agent -> reply via Cloud API
import { neon } from "@neondatabase/serverless";
import { handleInbound, verifyMeta, waSend } from "../../_lib/channels.js";

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (u.searchParams.get("hub.mode") === "subscribe" &&
      u.searchParams.get("hub.verify_token") === env.META_VERIFY_TOKEN) {
    return new Response(u.searchParams.get("hub.challenge") || "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  if (!(await verifyMeta(raw, request.headers.get("x-hub-signature-256"), env.META_APP_SECRET)))
    return new Response("bad signature", { status: 403 });

  let body; try { body = JSON.parse(raw); } catch { return new Response("ok"); }
  try {
    const sql = neon(env.DATABASE_URL);
    const entries = body.entry || [];
    for (const e of entries) {
      for (const ch of (e.changes || [])) {
        const v = ch.value || {};
        const msg = (v.messages || [])[0];
        if (!msg) {
          // Delivery receipts: a "failed" status carries the only explanation Meta gives for an
          // accepted-but-undelivered reply (display-name review, unsupported recipient, 24h window…).
          const st = (v.statuses || []).map((x) => ({ status: x.status, id: (x.id || "").slice(-12), to: x.recipient_id, errors: x.errors }));
          console.log("[wa] status event", JSON.stringify(st).slice(0, 800));
          continue;
        }
        if (msg.type !== "text") { console.log("[wa] ignoring non-text message type", msg.type); continue; }
        const contact = (v.contacts || [])[0] || {};
        // Sender id: messages[].from normally; contacts[].wa_id is the same number and is the fallback.
        // Classic payloads carry a phone number (from / wa_id). Accounts with a WhatsApp username
        // arrive as from_user_id / contacts[].user_id (e.g. "DO.16039…") with no phone number at all.
        const from = msg.from || contact.wa_id || msg.from_user_id || contact.user_id;
        const text = msg.text && msg.text.body;
        const name = (contact.profile && (contact.profile.name || contact.profile.username)) || null;
        console.log("[wa] inbound from", from, "len", (text || "").length, "msgKeys", JSON.stringify(Object.keys(msg)));
        if (!from) { console.error("[wa] no sender id; contacts", JSON.stringify(v.contacts || [])); continue; }
        const out = await handleInbound(env, sql, { channel: "whatsapp", externalId: from, text, name });
        console.log("[wa] agent reply len", (out && out.reply || "").length, "error", out && out.error);
        const sent = await waSend(env, from, out.reply);
        console.log("[wa] send", sent && sent.status, sent && sent.body);
      }
    }
    return new Response("ok");
  } catch (e) {
    console.error("[wa] handler error", e && e.message);
    return new Response("ok");                                  // always 200 so Meta doesn't retry-storm
  }
}
