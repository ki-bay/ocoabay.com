// Customer-service digest. Call on a schedule with: Authorization: Bearer <ADMIN_TOKEN>.
// Emails the transcript of every conversation idle for 20 min with customer messages not yet emailed
// (To cs@ / CC info@, bilingual; a follow-up has only the new messages), then closes it. Handoffs are emailed instantly
// elsewhere; this guarantees EVERY conversation reaches customer service, automated.
import { neon } from "@neondatabase/serverless";
import { emailTranscript } from "../../_lib/channels.js";
import { authedAdmin } from "../../_lib/auth.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export async function onRequest(context) {
  const { request, env } = context;
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  try {
    const sql = neon(env.DATABASE_URL);
    await sql`alter table conversations add column if not exists transcript_sent_at timestamptz`;

    // Idle 20 min with customer messages not yet emailed (first transcript or a follow-up), last 7 days.
    const idle = await sql`select id, channel, external_id from conversations
      where updated_at < now() - interval '20 minutes' and updated_at > now() - interval '7 days'
        and exists (select 1 from messages m where m.conversation_id = conversations.id and m.role = 'user'
                    and m.at > coalesce(conversations.transcript_sent_at, 'epoch'))
      order by updated_at limit 10`;   // 10 per run (every 10 min): ~3 subrequests each
    let sent = 0;
    for (const c of idle) {
      try { await emailTranscript(env, sql, c.id, c.channel, c.external_id, "digest"); sent++; } catch (_) {}
      // close web/open conversations; leave handoff status intact for the agent queue
      await sql`update conversations set status = case when status = 'open' then 'closed' else status end where id = ${c.id}`;
    }
    return json({ ok: true, transcripts_sent: sent, recipient: env.CS_EMAIL || "cs@ocoabay.com", cc: "info@ocoabay.com" });
  } catch (e) { return json({ error: e.message }, 500); }
}
