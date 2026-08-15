// POST /api/booking/cancel { reservation_id, email }
// Self-service cancellation. Automatic, no-questions-asked full refund via Stripe IF cancelled
// before 9:00am Dominican Republic time on the day of the excursion; after that cutoff, the
// reservation is still cancelled (seat freed) but no refund is issued, per policy.
import { db, json, logEvent, stripeApi } from "../../_lib/booking.js";

const DR_CUTOFF_UTC_HOUR = 13; // 09:00 America/Santo_Domingo (UTC-4, no DST) = 13:00 UTC

export async function onRequestPost({ request, env }) {
  try {
    const sql = db(env);
    const b = await request.json();
    const rows = await sql`select r.id, r.state, r.slot_id, r.club_slot_id, r.party_size, r.email, r.name, r.language,
      r.total_cents, r.pay_currency, a.starts_at
      from reservations r left join availability_slots a on a.id = r.slot_id where r.id = ${b.reservation_id}`;
    if (!rows.length) return json({ error: "Reservation not found" }, 404);
    const r = rows[0];
    if ((b.email || "").trim().toLowerCase() !== (r.email || "").toLowerCase())
      return json({ error: "Email does not match this reservation" }, 403);
    if (["cancelled", "completed", "expired"].includes(r.state)) return json({ error: `Already ${r.state}` }, 409);

    // Refund eligibility: strictly before 09:00 DR time on the excursion's own date.
    let eligible = false;
    if (r.starts_at) {
      const excursionDate = new Date(r.starts_at).toISOString().slice(0, 10);
      const cutoff = new Date(`${excursionDate}T${String(DR_CUTOFF_UTC_HOUR).padStart(2, "0")}:00:00Z`);
      eligible = Date.now() < cutoff.getTime();
    }

    let refunded = false, refundedTotal = 0;
    if (eligible) {
      const paid = await sql`select id, amount_cents, currency, stripe_payment_intent from payments
        where reservation_id = ${r.id} and status = 'paid' and stripe_payment_intent is not null`;
      for (const p of paid) {
        const rf = await stripeApi(env, "refunds", { payment_intent: p.stripe_payment_intent });
        if (rf && !rf.error) {
          await sql`update payments set status = 'refunded' where id = ${p.id}`;
          refunded = true; refundedTotal += p.amount_cents;
        }
      }
    }

    if (r.slot_id && r.party_size) await sql`update availability_slots set booked = greatest(0, booked - ${r.party_size}) where id = ${r.slot_id}`;
    if (r.club_slot_id && r.party_size) await sql`update availability_slots set booked = greatest(0, booked - ${r.party_size}) where id = ${r.club_slot_id}`;
    await sql`update reservations set state = 'cancelled', status = 'cancelled' where id = ${r.id}`;
    await logEvent(sql, r.id, r.state, "cancelled", "customer", { policy: refunded ? "same-day-before-9am-refund" : "no-refund", eligible });

    try {
      const { sendCancellationEmail, sendStaffCancellationAlert } = await import("../../_lib/email.js");
      await sendCancellationEmail(env, { reservationId: r.id, email: r.email, name: r.name, language: r.language, refunded, amountCents: refundedTotal, currency: r.pay_currency });
      await sendStaffCancellationAlert(env, { reservationId: r.id, name: r.name, email: r.email, refunded, amountCents: refundedTotal, currency: r.pay_currency });
    } catch (_) {}

    return json({ ok: true, state: "cancelled", refund: refunded, refunded_cents: refundedTotal,
      note: refunded ? "Refunded automatically — before the 9am same-day cutoff." : "Per policy, no refund after 9am on the day of the excursion." });
  } catch (e) { return json({ error: e.message }, 500); }
}
