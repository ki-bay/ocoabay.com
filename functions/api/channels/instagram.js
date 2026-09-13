// Instagram (Messenger Graph) webhook.
//   GET  -> Meta verification
//   POST -> inbound DM -> agent -> reply via Graph send API
import { neon } from "@neondatabase/serverless";
import { handleInbound, verifyMeta, igSend, igFetchName } from "../../_lib/channels.js";

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (u.searchParams.get("hub.mode") === "subscribe" &&
      u.searchParams.get("hub.verify_token") === env.META_VERIFY_TOKEN) {
    return new Response(u.searchParams.get("hub.challenge") || "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

// Instagram's audio attachment URL is a directly-fetchable Meta CDN link (short-lived, no auth
// header needed). Whisper via Workers AI wants raw audio bytes as a plain array of numbers.
async function transcribeVoiceNote(env, audioUrl) {
  if (!env.AI) return null;
  try {
    const audioRes = await fetch(audioUrl);
    if (!audioRes.ok) return null;
    const buf = await audioRes.arrayBuffer();
    const result = await env.AI.run("@cf/openai/whisper", { audio: [...new Uint8Array(buf)] });
    return (result && result.text && result.text.trim()) || null;
  } catch (e) { console.log("transcribeVoiceNote error:", e.message); return null; }
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  // Signature check is mandatory: without it anyone can POST fake DMs and make the agent reply
  // (and email transcripts) to arbitrary Instagram ids. Never bypass this in a deployed build.
  if (!(await verifyMeta(raw, request.headers.get("x-hub-signature-256"), env.META_APP_SECRET)))
    return new Response("bad signature", { status: 403 });

  let body; try { body = JSON.parse(raw); } catch { return new Response("ok"); }
  try {
    const sql = neon(env.DATABASE_URL);
    for (const e of (body.entry || [])) {
      for (const m of (e.messaging || [])) {
        if (!m.message || m.message.is_echo) continue;
        const from = m.sender && m.sender.id;
        if (!from) continue;
        const existing = await sql`select 1, language from conversations where channel = 'instagram' and external_id = ${from}`;
        const lang = existing.length && existing[0].language === "en" ? "en" : "es";
        let text = m.message.text;
        // Voice notes arrive with no `text` field, just an audio attachment — transcribe with
        // Workers AI (Whisper) so the customer never has to know it wasn't typed. Images/stickers/
        // video still get a plain decline, since transcription doesn't apply to those.
        if (!text) {
          const audioAttachment = (m.message.attachments || []).find((a) => a.type === "audio");
          if (audioAttachment?.payload?.url) {
            text = await transcribeVoiceNote(env, audioAttachment.payload.url);
          }
          if (!text) {
            const fallback = lang === "en"
              ? "I can't process photos, videos, or stickers yet — could you type your question instead? 🙂"
              : "Por ahora no puedo procesar fotos, videos ni stickers — ¿me lo puedes escribir en texto? 🙂";
            await igSend(env, from, fallback);
            continue;
          }
        }
        const name = existing.length ? null : await igFetchName(env, from);
        const out = await handleInbound(env, sql, { channel: "instagram", externalId: from, text, name });
        const sendRes = await igSend(env, from, out.reply);
        // Keep ONE line of send diagnostics: a non-2xx from Graph is the only way to see delivery failures.
        if (!sendRes || !sendRes.ok) console.log("IG send failed:", from, sendRes && sendRes.status, sendRes && sendRes.text ? (await sendRes.text()).slice(0, 300) : "");
      }
    }
    return new Response("ok");
  } catch (e) { console.log("IG webhook error:", e.message); return new Response("ok"); }  // always 200 so Meta doesn't retry-storm
}
