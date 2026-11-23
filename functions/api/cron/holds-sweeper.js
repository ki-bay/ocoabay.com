// Holds sweeper. Call on a schedule with: Authorization: Bearer <ADMIN_TOKEN>.
// (1) releases expired in-flight holds; (2) expires stale Stripe-pending reservations (>60m unpaid,
// full or deposit), freeing their seats and alerting staff. No-Stripe "arrange payment" reservations are left for staff.
import { neon } from "@neondatabase/serverless";
import { authedAdmin } from "../../_lib/auth.js";
import { stripeApi, payFailReason } from "../../_lib/booking.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export async function onRequest(context) {
  const { request, env } = context;
  if (!authedAdmin(request, env)) return json({ error: "Unauthorized" }, 401);
  try {
    const sql = neon(env.DATABASE_URL);

    // (1) release capacity for expired holds (session + linked Club House), then delete them
    await sql`update availability_slots a set held = greatest(0, a.held - h.qty)
      from holds h where h.slot_id = a.id and h.expires_at < now()`;
    await sql`update availability_slots a set held = greatest(0, a.held - h.qty)
      from holds h where h.club_slot_id = a.id and h.expires_at < now()`;
    const dropped = await sql`delete from holds where expires_at < now() returning id`;

    // (2) expire stale unpaid Stripe reservations (>60 min, full or 25% deposit). The PaymentIntent is
    // cancelled first so the customer can't pay after the seats are released; if Stripe says it already
    // went through (or is processing), the row is left for the webhook to confirm. Max 3 per run to stay
    // inside the 50-subrequest budget of the shared cron tick.
    const stale = await sql`select r.id, r.slot_id, r.club_slot_id, r.party_size, p.stripe_payment_intent pi, p.created_at paid_try
      from reservations r join payments p on p.reservation_id = r.id
      where r.state = 'pending_payment' and p.kind in ('full', 'deposit') and p.status = 'pending'
        and p.stripe_payment_intent is not null and p.created_at < now() - interval '60 minutes'
      order by p.created_at limit 3`;
    let expired = 0, alerted = 0;
    for (const r of stale) {
      let reason = null;
      if (env.STRIPE_SECRET_KEY) {
        const pi = await stripeApi(env, `payment_intents/${r.pi}/cancel`, { cancellation_reason: "abandoned", "expand[]": "latest_charge" });
        const st = pi.status || (pi.error && pi.error.payment_intent && pi.error.payment_intent.status);
        if (st === "succeeded" || st === "processing" || st === "requires_capture") continue;
        reason = payFailReason(pi);
      }
      if (r.slot_id && r.party_size) await sql`update availability_slots set booked = greatest(0, booked - ${r.party_size}) where id = ${r.slot_id}`;
      if (r.club_slot_id && r.party_size) await sql`update availability_slots set booked = greatest(0, booked - ${r.party_size}) where id = ${r.club_slot_id}`;
      await sql`update reservations set state = 'expired', status = 'expired' where id = ${r.id}`;
      await sql`update payments set status = 'failed' where reservation_id = ${r.id} and status = 'pending'`;
      await sql`insert into reservation_events (reservation_id, from_state, to_state, actor) values (${r.id}, 'pending_payment', 'expired', 'sweeper')`;
      expired++;
      // Staff alert so someone can call the guest. Skipped for old backlog (>1 day) and when the same
      // guest has a newer attempt (that one gets its own alert or confirmation).
      if (Date.now() - new Date(r.paid_try).getTime() < 864e5) {
        const { sendStaffPaymentFailedAlert } = await import("../../_lib/email.js");
        if (await sendStaffPaymentFailedAlert(env, { sql, reservationId: r.id, reason })) alerted++;
      }
    }

    return json({ ok: true, holds_released: dropped.length, reservations_expired: expired, payment_alerts: alerted });
  } catch (e) { return json({ error: e.message }, 500); }
}
