// Admin order management — requires Authorization: Bearer <ADMIN_TOKEN>.
//   GET  /api/admin?view=orders
//   POST /api/admin {action:'status', id, status}
//   POST /api/admin {action:'tracking', id, tracking}
import { neon } from "@neondatabase/serverless";
import { stripeApi } from "../_lib/booking.js";
import { authedAdmin } from "../_lib/auth.js";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const STATUSES = ["pending_payment", "processing", "completed", "shipped", "cancelled", "refunded"];

const authed = authedAdmin;

// Meta Graph error bodies are JSON ({ error: { message, code } }); surface just the message to staff.
function metaError(body) {
  try { const e = JSON.parse(body || "{}").error; if (e && e.message) return e.message + (e.code ? ` (code ${e.code})` : ""); } catch (_) {}
  return String(body || "unknown error").slice(0, 200);
}

// Which Meta assets this app is connected to (Page, Instagram account, WhatsApp number), read live
// from the Graph API with the app's own tokens. Shown in the admin Conversations tab so staff (and
// Meta's App Review) can see exactly which accounts replies are sent from. Never returns tokens.
async function metaAssets(env) {
  const G = "https://graph.facebook.com/v21.0";
  const out = { page: null, instagram: null, whatsapp: null, auth: "System user access token (server-to-server, no end-user login)" };
  if (env.INSTAGRAM_TOKEN && env.PAGE_ID) {
    try {
      const r = await fetch(`${G}/${env.PAGE_ID}?fields=name,picture{url},instagram_business_account{id,username,name,profile_picture_url}&access_token=${env.INSTAGRAM_TOKEN}`);
      const d = await r.json();
      if (d.error) out.page = { error: d.error.message };
      else {
        out.page = { id: d.id, name: d.name, picture: d.picture && d.picture.data && d.picture.data.url };
        const ig = d.instagram_business_account;
        if (ig) out.instagram = { id: ig.id, username: ig.username, name: ig.name, picture: ig.profile_picture_url };
      }
    } catch (e) { out.page = { error: e.message }; }
  }
  if (env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID) {
    try {
      const r = await fetch(`${G}/${env.WHATSAPP_PHONE_ID}?fields=display_phone_number,verified_name,quality_rating`, { headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}` } });
      const d = await r.json();
      out.whatsapp = d.error ? { error: d.error.message } : { number: d.display_phone_number, name: d.verified_name, quality: d.quality_rating };
    } catch (e) { out.whatsapp = { error: e.message }; }
  }
  return out;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ error: "Unauthorized" }, 401);
  try {
    const sql = neon(env.DATABASE_URL);
    const view = new URL(request.url).searchParams.get("view");
    // Online booking payments that never went through, with Stripe's reason (read-only; last 30 days, max 40).
    if (view === "payment_failures") {
      const { payFailReason } = await import("../_lib/booking.js");
      const url = new URL(request.url);
      const rows = await sql`select p.status, r.created_at, r.name, r.email, r.phone, r.state, r.pay_mode, r.pay_currency, s.name_en service, p.stripe_payment_intent pi
        from payments p join reservations r on r.id = p.reservation_id left join services s on s.id = r.service_id
        where p.stripe_payment_intent is not null and (p.status <> 'paid' or ${url.searchParams.get("all") === "1"}) and p.kind in ('full', 'deposit')
          and r.created_at > now() - interval '30 days' order by r.created_at desc limit 40`;
      const out = [];
      for (const x of rows) {
        const pi = await stripeApi(env, `payment_intents/${x.pi}?expand[]=latest_charge`);
        const ch = pi.latest_charge && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
        out.push({ livemode: pi.livemode, db_status: x.status, created_at: x.created_at, name: x.name, email: x.email, service: x.service, state: x.state, pay_mode: x.pay_mode, currency: x.pay_currency,
          stripe_status: pi.status || null, amount: pi.amount != null ? pi.amount / 100 : null, stripe_currency: pi.currency || null,
          card: ch && ch.payment_method_details && ch.payment_method_details.card ? `${ch.payment_method_details.card.brand} ${ch.payment_method_details.card.funding} · ${ch.payment_method_details.card.country}` : null,
          three_d_secure: ch && ch.payment_method_details && ch.payment_method_details.card && ch.payment_method_details.card.three_d_secure ? ch.payment_method_details.card.three_d_secure.result : null,
          risk: ch && ch.outcome ? `${ch.outcome.risk_level || ""} ${ch.outcome.risk_score ?? ""}`.trim() : null,
          reason: payFailReason(pi) });
      }
      const pk = env.STRIPE_PUBLISHABLE_KEY || "";
      return json({ ok: true, stripe_mode: { secret: (env.STRIPE_SECRET_KEY || "").startsWith("sk_live") || (env.STRIPE_SECRET_KEY || "").startsWith("rk_live") ? "live" : "test", publishable: pk.startsWith("pk_live") ? "live" : "test" }, failures: out });
    }
    // Store products + availability (staff mark items sold out / available from the Products tab).
    if (view === "products") {
      const rows = await sql`select woo_id, name, slug, price_cents, currency, stock_status from products
        where woo_id is not null order by (stock_status = 'outofstock') desc, name`;
      return json({ ok: true, products: rows });
    }
    // Instagram profile lookup check: ?view=ig-profile&id=<IGSID> -> { name, username } or the Graph error.
    if (view === "ig-profile") {
      const { igProfile } = await import("../_lib/channels.js");
      return json(await igProfile(env, new URL(request.url).searchParams.get("id") || ""));
    }
    // Brevo plan and remaining credits (sizes the campaign batches) — never returns the key.
    if (view === "brevo") {
      const r = await fetch("https://api.brevo.com/v3/account", { headers: { "api-key": env.BREVO_API_KEY || "", Accept: "application/json" } });
      const d = await r.json().catch(() => ({}));
      const sent = await sql`select count(*)::int n from campaign_sends where sent_at > now() - interval '24 hours'`.catch(() => [{ n: null }]);
      // ?check=<email>: the latest email Brevo sent to that address, to verify template params rendered.
      const check = new URL(request.url).searchParams.get("check");
      if (check) {
        const h = { "api-key": env.BREVO_API_KEY || "", Accept: "application/json" };
        const list = await (await fetch(`https://api.brevo.com/v3/smtp/emails?email=${encodeURIComponent(check)}&limit=1&sort=desc`, { headers: h })).json().catch(() => ({}));
        const m = (list.transactionalEmails || [])[0];
        if (!m) return json({ ok: false, error: "no email found", raw: list.message || null });
        const d = await (await fetch(`https://api.brevo.com/v3/smtp/emails/${m.uuid}`, { headers: h })).json().catch(() => ({}));
        const body = d.body || "";
        return json({ ok: true, subject: d.subject, date: d.date, events: (d.events || []).map((e) => e.name),
          unrendered: /\{\{/.test(body), greeting: (body.match(/Estimado equipo de [^<]{0,60}|>Hola,</) || [null])[0], unsub: (body.match(/api\/unsubscribe\?e=[^"&]+/) || [null])[0] });
      }
      return json({ ok: r.ok, plan: d.plan || null, relay: d.relay ? { enabled: d.relay.enabled } : null, error: r.ok ? null : d.message, campaign_sent_24h: sent[0].n });
    }
    if (view === "reservations") {
      const reservations = await sql`select id, created_at, experience, name, email, phone,
        arrival_date, people, message, status from reservations where service_id is null order by created_at desc limit 300`;
      return json({ reservations, resv_statuses: ["new", "confirmed", "completed", "cancelled"] });
    }
    if (view === "bookings") {
      const bookings = await sql`select r.id, r.created_at, r.state, r.email, r.name, r.phone,
        r.party_size, r.total_cents, r.deposit_cents, r.balance_cents, r.pay_mode, r.pay_currency,
        exists (select 1 from payments p where p.reservation_id = r.id and p.kind in ('full', 'deposit') and p.status = 'paid') paid,
        s.name_en service, s.slug, a.starts_at, a.label
        from reservations r
        left join services s on s.id = r.service_id
        left join availability_slots a on a.id = r.slot_id
        where r.service_id is not null order by r.created_at desc limit 300`;
      return json({ bookings, states: ["pending_payment", "confirmed", "completed", "cancelled", "expired"] });
    }
    if (view === "conversations") {
      const conversations = await sql`select c.id, c.channel, c.status, c.language, c.created_at, c.updated_at,
        c.external_id, c.reference,
        coalesce(cu.name, (select x.name from customers x where x.email = c.channel || ':' || c.external_id limit 1)) customer_name,
        cu.email customer_email, cu.phone customer_phone,
        (select count(*) from messages m where m.conversation_id = c.id)::int msgs,
        (select content from messages m where m.conversation_id = c.id and m.role = 'user' order by m.at desc limit 1) last_user
        from conversations c left join customers cu on cu.id = c.customer_id
        order by (c.status = 'handoff') desc, c.updated_at desc limit 200`;
      return json({ conversations });
    }
    if (view === "conversation") {
      const id = new URL(request.url).searchParams.get("id");
      const messages = await sql`select role, content, at from messages where conversation_id = ${id} order by at`;
      const conv = await sql`select c.reference, c.external_id, c.channel, c.status, cu.name customer_name, cu.email customer_email,
        (select x.name from customers x where x.email = c.channel || ':' || c.external_id limit 1) channel_name
        from conversations c left join customers cu on cu.id = c.customer_id where c.id = ${id}`;
      const cv = conv[0] || {};
      return json({ messages, reference: cv.reference, external_id: cv.external_id, channel: cv.channel, status: cv.status,
        contact_name: cv.customer_name || cv.channel_name || null });
    }
    if (view === "export") {
      const type = new URL(request.url).searchParams.get("type");
      let rows = [], cols = [];
      if (type === "customers") { rows = await sql`select id, created_at, email, name, phone, country, language, marketing_consent from customers order by created_at desc`; cols = ["id", "created_at", "email", "name", "phone", "country", "language", "marketing_consent"]; }
      else if (type === "reservations") { rows = await sql`select id, created_at, state, email, name, phone, experience, arrival_date, party_size, total_cents, currency from reservations order by created_at desc`; cols = ["id", "created_at", "state", "email", "name", "phone", "experience", "arrival_date", "party_size", "total_cents", "currency"]; }
      else if (type === "orders") { rows = await sql`select id, created_at, status, email, name, total_cents, currency, coupon_code, tracking from orders order by created_at desc`; cols = ["id", "created_at", "status", "email", "name", "total_cents", "currency", "coupon_code", "tracking"]; }
      else return json({ error: "type must be customers|reservations|orders" }, 400);
      const esc = (v) => v == null ? "" : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
      const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
      return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="${type}.csv"`, "Cache-Control": "no-store" } });
    }
    if (view === "attendance") {
      const u = new URL(request.url);
      let from = u.searchParams.get("from"), to = u.searchParams.get("to");
      if (!from) from = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
      const punches = await sql`select device_user_id, punched_at, status from device_punches
        where (punched_at at time zone 'America/Santo_Domingo')::date >= ${from}::date
          and (${to}::text is null or (punched_at at time zone 'America/Santo_Domingo')::date <= ${to}::date)
        order by device_user_id, punched_at`;

      const LEGAL = 44; // DR legal weekly hours
      const drDate = (ts) => new Date(new Date(ts).getTime() - 4 * 3600000).toISOString().slice(0, 10);
      const weekKey = (ds) => { const dt = new Date(ds + "T00:00:00Z"); const m = (dt.getUTCDay() + 6) % 7; dt.setUTCDate(dt.getUTCDate() - m); return dt.toISOString().slice(0, 10); };
      const r2 = (n) => Math.round(n * 100) / 100;
      const byUser = {};
      for (const p of punches) (byUser[p.device_user_id] = byUser[p.device_user_id] || []).push(p);

      const employees = [];
      for (const uid of Object.keys(byUser).sort()) {
        const ps = byUser[uid].sort((a, b) => new Date(a.punched_at) - new Date(b.punched_at));
        const dayHours = {}, weekHours = {}, pairs = [];
        for (let i = 0; i + 1 < ps.length; i += 2) {
          const ci = new Date(ps[i].punched_at), co = new Date(ps[i + 1].punched_at);
          const hrs = Math.max(0, (co - ci) / 3600000);
          const d = drDate(ps[i].punched_at);
          dayHours[d] = (dayHours[d] || 0) + hrs;
          weekHours[weekKey(d)] = (weekHours[weekKey(d)] || 0) + hrs;
          pairs.push({ date: d, in: ci.toISOString(), out: co.toISOString(), hours: r2(hrs) });
        }
        const total = Object.values(dayHours).reduce((a, b) => a + b, 0);
        const ot = Object.values(weekHours).reduce((a, h) => a + Math.max(0, h - LEGAL), 0);
        employees.push({
          device_user_id: uid, days: Object.keys(dayHours).length,
          total_hours: r2(total), regular_hours: r2(total - ot), overtime_hours: r2(ot),
          open_punch: ps.length % 2 === 1, pairs,
          daily: Object.keys(dayHours).sort().map((d) => ({ date: d, hours: r2(dayHours[d]) })),
        });
      }
      return json({ from, to: to || null, legal_week_hours: LEGAL, employees });
    }
    if (view === "social") {
      // Daily Instagram/Facebook posts (see BLOG-SOCIAL-AUTOMATION.md §10) + the blog drafts they link to.
      const url = new URL(request.url);
      const from = url.searchParams.get("from") || new Date(Date.now() - 4 * 3600e3 - 864e5).toISOString().slice(0, 10);
      const to = url.searchParams.get("to") || new Date(Date.now() - 4 * 3600e3 + 13 * 864e5).toISOString().slice(0, 10);
      const posts = await sql`select s.id, s.post_date, s.scheduled_at, s.status, s.caption, s.fb_text, s.slides, s.post_id, s.error,
        s.ig_permalink, s.fb_permalink, s.approved_at, b.status blog_status, t.title blog_title, t.slug blog_slug
        from social_posts s left join blog_posts b on b.id = s.post_id left join blog_translations t on t.post_id = s.post_id and t.lang = 'es'
        where s.kind = 'daily' and s.post_date between ${from} and ${to} order by s.post_date`;
      const totals = await sql`select status, count(*)::int n, min(post_date) first, max(post_date) last from social_posts where kind = 'daily' group by status`;
      const { previewToken } = await import("../_lib/blog.js");
      for (const p of posts) if (p.blog_slug) p.blog_preview = `/blog/${p.blog_slug}/?preview=${await previewToken(env, p.blog_slug)}`;
      return json({ from, to, posts, totals, facebook_ready: !!env.META_PUBLISH_TOKEN });
    }
    if (view === "meta_assets") {
      // Latest "Connect with Facebook" grant (see admin/meta-connect.js); the table exists only after
      // the first connection.
      let login = null;
      try { [login] = await sql`select at, fb_user_name, granted, declined, pages from meta_connections order by at desc limit 1`; } catch (_) {}
      return json({ ...(await metaAssets(env)), login: login || null });
    }
    if (view === "system") {
      // Operational view for the System tab: last cron runs + which integrations are configured
      // (presence only, never values). /api/health (public) is fetched separately by the panel.
      let runs = [];
      try { runs = await sql`select job, ran_at, ok, status, ms, left(detail, 300) detail from cron_runs order by ran_at desc limit 80`; } catch (_) {}
      const configured = {
        stripe: !!env.STRIPE_SECRET_KEY, stripe_webhook: !!env.STRIPE_WEBHOOK_SECRET, email_brevo: !!env.BREVO_API_KEY,
        ai_anthropic: !!env.ANTHROPIC_API_KEY, whatsapp: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID),
        instagram: !!(env.INSTAGRAM_TOKEN && env.PAGE_ID), meta_webhook_secret: !!env.META_APP_SECRET,
        odoo: !!(env.ODOO_URL && env.ODOO_API_KEY), odoo_post_invoices: !!env.ODOO_POST_INVOICES,
        inbound_email_forward: !!env.CS_FORWARD_TO, public_url: env.PUBLIC_URL || null, cs_email: env.CS_EMAIL || null,
      };
      return json({ runs, configured });
    }
    if (view === "availability") {
      const u = new URL(request.url);
      const slug = u.searchParams.get("service");
      const slots = await sql`select a.id, a.starts_at, a.label, a.capacity, a.booked, a.held, a.status, s.slug
        from availability_slots a join services s on s.id = a.service_id
        where (${slug}::text is null or s.slug = ${slug})
          and a.starts_at > now() order by a.starts_at limit 200`;
      const services = await sql`select slug, name_en from services where active = true order by id`;
      return json({ slots, services });
    }
    const orders = await sql`select id, created_at, status, email, name, phone, shipping, notes,
      subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, currency,
      coupon_code, tracking, payment_intent, paid_at, items, fulfillment_method, package_size, picked_items
      from orders order by created_at desc limit 200`;
    const stats = await sql`select status, count(*)::int n, coalesce(sum(total_cents),0)::int rev from orders group by status`;
    const resvCount = await sql`select count(*)::int n from reservations where status = 'new'`;
    return json({ orders, stats, statuses: STATUSES, new_reservations: resvCount[0].n });
  } catch (e) { return json({ error: e.message }, 500); }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ error: "Unauthorized" }, 401);
  try {
    const sql = neon(env.DATABASE_URL);
    const body = await request.json();
    if (body.action === "status") {
      if (!STATUSES.includes(body.status)) return json({ error: "Bad status" }, 400);
      const before = await sql`select status, items, payment_intent, total_cents, currency, email, name, language from orders where id = ${body.id}`;
      if (!before.length) return json({ error: "Order not found" }, 404);
      const prevStatus = before[0].status;
      const wasAlreadyClosed = prevStatus === "cancelled" || prevStatus === "refunded";

      const paid = body.status === "completed" || body.status === "processing";
      const rows = await sql`update orders set status = ${body.status}, paid_at = case when ${paid} and paid_at is null then now() else paid_at end
        where id = ${body.id} returning id, email, name, tracking, fulfillment_method, language`;

      // Cancelling or refunding (for the first time) puts stock back.
      if ((body.status === "cancelled" || body.status === "refunded") && !wasAlreadyClosed) {
        for (const l of before[0].items || []) {
          await sql`update products set low_stock = coalesce(low_stock,0) + ${l.qty} where woo_id = ${l.product_id} and low_stock is not null`;
        }
      }

      if (body.status === "shipped" && rows.length) {
        try {
          const { sendShippedEmail } = await import("../_lib/email.js");
          await sendShippedEmail(env, { orderId: rows[0].id, email: rows[0].email, name: rows[0].name, tracking: rows[0].tracking, fulfillmentMethod: rows[0].fulfillment_method, lang: rows[0].language || "en" });
        } catch (_) {}
      }

      // Refunded (for the first time) actually issues the Stripe refund, not just a label change.
      if (body.status === "refunded" && prevStatus !== "refunded") {
        let refundResult = { issued: false, reason: "no payment_intent on file" };
        if (before[0].payment_intent) {
          const r = await stripeApi(env, "refunds", { payment_intent: before[0].payment_intent });
          if (r && !r.error) {
            refundResult = { issued: true };
            try {
              const { sendRefundEmail } = await import("../_lib/email.js");
              await sendRefundEmail(env, { orderId: body.id, email: before[0].email, name: before[0].name, amountCents: before[0].total_cents, currency: before[0].currency, lang: before[0].language || "en" });
            } catch (_) {}
          } else {
            refundResult = { issued: false, reason: r && r.error ? r.error.message : "Stripe refund failed" };
          }
        }
        return json({ ok: true, refund: refundResult });
      }
      return json({ ok: true });
    }
    if (body.action === "stock") {
      const st = body.in_stock ? "instock" : "outofstock";
      const r = await sql`update products set stock_status = ${st} where woo_id = ${parseInt(body.woo_id, 10)} returning woo_id, name, stock_status`;
      if (!r.length) return json({ error: "Product not found" }, 404);
      return json({ ok: true, product: r[0] });
    }
    if (body.action === "tracking") {
      await sql`update orders set tracking = ${body.tracking || null} where id = ${body.id}`;
      return json({ ok: true });
    }
    if (body.action === "fulfillment") {
      const allowed = ["pickup_ocoabay", "pickup_santo_domingo", "customer_messenger", "bm_cargo"];
      if (body.fulfillment_method && !allowed.includes(body.fulfillment_method)) return json({ error: "Bad fulfillment_method" }, 400);
      await sql`update orders set fulfillment_method = ${body.fulfillment_method || null}, package_size = ${body.package_size || null} where id = ${body.id}`;
      return json({ ok: true });
    }
    if (body.action === "pick_item") {
      const rows = await sql`select picked_items from orders where id = ${body.id}`;
      if (!rows.length) return json({ error: "Order not found" }, 404);
      let picked = rows[0].picked_items || [];
      const idx = String(body.product_id);
      picked = body.picked ? [...new Set([...picked, idx])] : picked.filter((p) => p !== idx);
      await sql`update orders set picked_items = ${JSON.stringify(picked)}::jsonb where id = ${body.id}`;
      return json({ ok: true, picked_items: picked });
    }
    if (body.action === "resv_status") {
      const allowed = ["new", "confirmed", "completed", "cancelled"];
      if (!allowed.includes(body.status)) return json({ error: "Bad status" }, 400);
      await sql`update reservations set status = ${body.status} where id = ${body.id}`;
      return json({ ok: true });
    }
    if (body.action === "booking_state") {
      const allowed = ["pending_payment", "confirmed", "completed", "cancelled", "expired"];
      if (!allowed.includes(body.state)) return json({ error: "Bad state" }, 400);
      const rows = await sql`select state, slot_id, club_slot_id, party_size from reservations where id = ${body.id}`;
      if (!rows.length) return json({ error: "Not found" }, 404);
      const r = rows[0];
      const wasActive = ["confirmed", "pending_payment"].includes(r.state);
      const nowReleased = ["cancelled", "expired"].includes(body.state);
      if (wasActive && nowReleased && r.party_size) {
        if (r.slot_id) await sql`update availability_slots set booked = greatest(0, booked - ${r.party_size}) where id = ${r.slot_id}`;
        if (r.club_slot_id) await sql`update availability_slots set booked = greatest(0, booked - ${r.party_size}) where id = ${r.club_slot_id}`;
      }
      await sql`update reservations set state = ${body.state}, status = ${body.state} where id = ${body.id}`;
      await sql`insert into reservation_events (reservation_id, from_state, to_state, actor) values (${body.id}, ${r.state}, ${body.state}, 'admin')`;
      return json({ ok: true });
    }
    if (body.action === "cs_booking") {
      const { getService, priceBooking, stripeApi } = await import("../_lib/booking.js");
      const email = (body.email || "").trim(), name = (body.name || "").trim();
      const lang = body.language === "es" ? "es" : "en";
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Name and valid email required" }, 400);
      const svc = await getService(sql, body.service);
      if (!svc) return json({ error: "Unknown service" }, 400);
      const qty = Math.max(1, parseInt(body.party_size, 10) || 1);

      // atomic reserve (session)
      const upd = await sql`update availability_slots set booked = booked + ${qty}
        where id = ${body.slot_id} and service_id = ${svc.id} and status = 'open' and starts_at > now()
          and booked + held + ${qty} <= capacity returning starts_at`;
      if (!upd.length) return json({ ok: false, error: "Slot unavailable for that party size" }, 409);
      const arrival = new Date(upd[0].starts_at).toISOString().slice(0, 10);

      // tour bookings also consume the Club House day pool
      let clubSlotId = null;
      if (svc.config && svc.config.uses_clubhouse) {
        const ch = await sql`update availability_slots a set booked = a.booked + ${qty}
          from services s where s.id = a.service_id and s.slug = 'club-house' and a.status = 'open'
            and (a.starts_at at time zone 'America/Santo_Domingo')::date = ${arrival}::date
            and a.booked + a.held + ${qty} <= a.capacity returning a.id`;
        if (!ch.length) {
          await sql`update availability_slots set booked = greatest(0, booked - ${qty}) where id = ${body.slot_id}`;
          return json({ ok: false, error: "Club House is full for that date" }, 409);
        }
        clubSlotId = ch[0].id;
      }
      const price = await priceBooking(sql, svc, qty, []);
      const payMode = (svc.config && svc.config.payment) || "full";

      let cust = await sql`select id from customers where email = ${email}`;
      if (!cust.length) cust = await sql`insert into customers (email, name, phone, language) values (${email}, ${name}, ${body.phone || null}, ${lang}) returning id`;
      const state = payMode === "none" ? "confirmed" : "pending_payment";

      const ins = await sql`insert into reservations
        (experience, name, email, phone, arrival_date, people, status, customer_id, service_id, slot_id, club_slot_id, state,
         party_size, details, language, subtotal_cents, tax_cents, service_charge_cents, total_cents, source, raw)
        values (${svc.name_en}, ${name}, ${email}, ${body.phone || null}, ${arrival}, ${qty}, ${state}, ${cust[0].id}, ${svc.id}, ${body.slot_id}, ${clubSlotId}, ${state},
         ${qty}, ${JSON.stringify(body.details || {})}, ${lang}, ${price.subtotal_cents}, ${price.tax_cents}, ${price.service_charge_cents}, ${price.total_cents}, 'cs', ${JSON.stringify({ by: "cs" })})
        returning id`;
      const rid = ins[0].id;
      await sql`insert into reservation_events (reservation_id, from_state, to_state, actor) values (${rid}, null, ${state}, 'cs')`;
      const elib = await import("../_lib/email.js");

      if (state === "confirmed") { try { await elib.sendBookingEmail(env, { sql, reservationId: rid }); } catch (_) {} return json({ ok: true, reservation_id: rid, state, payment: "none" }); }

      await sql`insert into payments (reservation_id, kind, amount_cents, currency, status, idempotency_key) values (${rid}, 'full', ${price.total_cents}, ${price.currency}, 'pending', ${rid + ":full"})`;
      if (env.STRIPE_SECRET_KEY) {
        const sess = await stripeApi(env, "checkout/sessions", {
          mode: "payment", success_url: "https://ocoabay.com/book/?paid=1", cancel_url: "https://ocoabay.com/book/?cancel=1",
          customer_email: email,
          "line_items[0][quantity]": "1",
          "line_items[0][price_data][currency]": price.currency.toLowerCase(),
          "line_items[0][price_data][unit_amount]": String(price.total_cents),
          "line_items[0][price_data][product_data][name]": `${svc.name_en} ×${qty} — ${arrival}`,
          "payment_intent_data[metadata][reservation_id]": String(rid),
          "metadata[reservation_id]": String(rid),
        });
        if (sess && sess.url) {
          try { await elib.sendPaymentLink(env, { sql, reservationId: rid, url: sess.url }); } catch (_) {}
          return json({ ok: true, reservation_id: rid, state, payment: "stripe", payment_url: sess.url, emailed: true });
        }
      }
      try { await elib.sendBookingEmail(env, { sql, reservationId: rid, arrange: true }); } catch (_) {}
      return json({ ok: true, reservation_id: rid, state, payment: "arrange" });
    }
    if (body.action === "send_message") {
      const c = await sql`select c.id, c.channel, c.external_id, c.language, cu.email customer_email, cu.name customer_name
        from conversations c left join customers cu on cu.id = c.customer_id where c.id = ${body.id}`;
      if (!c.length) return json({ error: "Conversation not found" }, 404);
      const conv = c[0];
      const text = (body.text || "").toString().slice(0, 2000).trim();
      if (!text) return json({ error: "Empty message" }, 400);
      await sql`insert into messages (conversation_id, role, content) values (${conv.id}, 'agent_human', ${text})`;
      await sql`update conversations set status = 'handoff', updated_at = now() where id = ${conv.id}`; // a human is now handling it
      let delivered = false, deliveryError = null;
      try {
        // Only report "delivered" when Meta accepted the message — previously these set delivered=true
        // unconditionally, so a rejected send (expired token, closed 24 h window…) looked successful.
        if (conv.channel === "whatsapp") {
          const { waSend } = await import("../_lib/channels.js");
          const r = await waSend(env, conv.external_id, text);
          if (r && r.status >= 200 && r.status < 300) delivered = true;
          else deliveryError = "WhatsApp rejected the message: " + metaError(r && r.body) ;
        } else if (conv.channel === "instagram") {
          const { igSend } = await import("../_lib/channels.js");
          const r = await igSend(env, conv.external_id, text);
          if (r && r.ok) delivered = true;
          else deliveryError = "Instagram rejected the message: " + (r ? metaError(await r.text().catch(() => "")) : "Instagram is not configured (token/Page ID missing or Page token unavailable).");
        }
        else if (conv.channel === "email") { const { sendEmail } = await import("../_lib/email.js"); await sendEmail(env, { to: conv.external_id, subject: "OcoaBay", html: text.replace(/\n/g, "<br>") }); delivered = true; }
        else if (conv.channel === "web") {
          if (!conv.customer_email) { deliveryError = "This customer never registered an email, so the reply can't be delivered — it's saved in the thread only."; }
          else {
            // Web chat has no live push to the widget — email is the only reliable way to reach
            // someone who isn't actively watching it, so mirror the reply there too.
            const { sendEmail } = await import("../_lib/email.js");
            const es = conv.language === "es";
            await sendEmail(env, { to: conv.customer_email, replyTo: "info@ocoabay.com", subject: es ? "Respuesta de OcoaBay" : "Reply from OcoaBay",
              html: `<p>${es ? "Hola" : "Hi"} ${conv.customer_name || ""},</p><p>${text.replace(/\n/g, "<br>")}</p><p style="margin-top:14px;color:#7a7068;font-size:13px">${es ? "Responde a este correo o continúa el chat en nuestra web." : "Reply to this email, or continue the chat on our website."}</p>` });
            delivered = true;
          }
        } else { deliveryError = `Unknown channel "${conv.channel}" — reply saved to the thread only.`; }
      } catch (e) { deliveryError = "Delivery failed: " + e.message; }
      return json({ ok: true, delivered, delivery_error: deliveryError, to: conv.customer_email || conv.external_id || null });
    }
    if (body.action === "social_status") {
      // approve / pending (undo) / skipped for one or more daily posts; "approved" also approves the linked blog draft.
      const allowed = ["approved", "pending", "skipped"];
      const ids = [].concat(body.ids || body.id || []).map(Number).filter(Boolean);
      if (!allowed.includes(body.status) || !ids.length) return json({ error: "Bad request" }, 400);
      const rows = await sql`update social_posts set status = ${body.status}, error = null,
        approved_by = case when ${body.status} = 'approved' then 'admin' else approved_by end,
        approved_at = case when ${body.status} = 'approved' then now() else approved_at end, updated_at = now()
        where id = any(${ids}) and kind = 'daily' and status in ('pending', 'approved', 'skipped', 'failed') returning id, post_id`;
      if (body.status === "approved") {
        const blogIds = rows.map((r) => r.post_id).filter(Boolean);
        if (blogIds.length) await sql`update blog_posts set status = 'approved', updated_at = now() where id = any(${blogIds}) and status = 'draft'`;
      }
      return json({ ok: true, updated: rows.length });
    }
    if (body.action === "social_caption") {
      if (!body.id || typeof body.caption !== "string" || body.caption.length > 2200) return json({ error: "Caption missing or longer than 2,200 characters (Instagram limit)" }, 400);
      await sql`update social_posts set caption = ${body.caption}, fb_text = ${typeof body.fb_text === "string" ? body.fb_text : body.caption}, updated_at = now()
        where id = ${body.id} and kind = 'daily' and status in ('pending', 'approved', 'failed', 'skipped')`;
      return json({ ok: true });
    }
    // A prepared report (HTML) to the approver only — never an arbitrary address.
    if (body.action === "email_report") {
      if (!body.subject || !body.html) return json({ error: "subject and html required" }, 400);
      const { sendEmail } = await import("../_lib/email.js");
      const to = env.SOCIAL_APPROVER || "info@babulashots.pl";
      return json({ ok: true, to, result: await sendEmail(env, { to, subject: String(body.subject).slice(0, 200), html: String(body.html), replyTo: "info@ocoabay.com" }) });
    }
    if (body.action === "social_plan") {
      const { sendFullPlan } = await import("../_lib/social-digest.js");
      return json({ ok: true, ...(await sendFullPlan(env, sql, env.SOCIAL_APPROVER || "info@babulashots.pl")) });
    }
    if (body.action === "social_digest") {
      const { sendWeekDigest } = await import("../_lib/social-digest.js");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(body.from || "") || !/^\d{4}-\d{2}-\d{2}$/.test(body.to || "")) return json({ error: "from/to required" }, 400);
      return json({ ok: true, ...(await sendWeekDigest(env, sql, body.from, body.to)) });
    }
    if (body.action === "conv_status") {
      const allowed = ["open", "handoff", "closed"];
      if (!allowed.includes(body.status)) return json({ error: "Bad status" }, 400);
      await sql`update conversations set status = ${body.status}, updated_at = now() where id = ${body.id}`;
      return json({ ok: true });
    }
    if (body.action === "block_slot" || body.action === "open_slot") {
      const st = body.action === "block_slot" ? "blocked" : "open";
      await sql`update availability_slots set status = ${st} where id = ${body.slot_id}`;
      return json({ ok: true });
    }
    return json({ error: "Bad action" }, 400);
  } catch (e) { return json({ error: e.message }, 500); }
}
