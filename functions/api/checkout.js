// POST /api/checkout — create an order from the current cart (no card capture yet).
// Body: { name, email, phone, fulfillment, address, city, country, notes } — address required for delivery only
// Snapshots subtotal/discount/shipping/tax/total, decrements stock, clears cart.
import { neon } from "@neondatabase/serverless";
import { loadCart, priceCart } from "../_lib/pricing.js";
import { getSessionCustomer } from "../_lib/auth.js";
import { langFromRequest } from "../_lib/i18n-shop.js";
import { normFulfillment, isPickup } from "../_lib/fulfillment.js";

function getCookie(request, name) {
  const h = request.headers.get("Cookie") || "";
  const m = h.match(new RegExp("(?:^|; )" + name + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  try {
    const body = await request.json();
    const email = (body.email || "").trim();
    const name = (body.name || "").trim();
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Valid email required" }, 400);
    if (!name) return json({ error: "Name required" }, 400);
    // Deliveries in DR are coordinated by phone/WhatsApp: a number is required (at least 7 digits).
    if ((String(body.phone || "").match(/\d/g) || []).length < 7) {
      return json({ error: body.lang === "es" ? "Escribe tu teléfono / WhatsApp para coordinar la entrega." : "Please enter your phone / WhatsApp number so we can coordinate delivery." }, 400);
    }

    const fulfillment = normFulfillment(body.fulfillment);
    if (fulfillment === "delivery" && !String(body.address || "").trim()) {
      return json({ error: body.lang === "es" ? "Escribe la dirección de entrega o elige recoger el pedido." : "Please enter a delivery address or choose pickup." }, 400);
    }

    const sql = neon(env.DATABASE_URL);
    const cartId = getCookie(request, "cart_id");
    const cart = await loadCart(sql, cartId);
    const items = cart?.items || [];
    if (!items.length) return json({ error: "Cart is empty" }, 400);

    const country = (body.country || cart?.country || "DO").toUpperCase();
    const priced = await priceCart(sql, items, { couponCode: cart?.coupon_code, country, fulfillment });
    if (!priced.lines.length) return json({ error: "No valid items" }, 400);
    const soldOut = priced.lines.filter((l) => l.stock_status === "outofstock");
    if (soldOut.length) {
      const { productName } = await import("../_lib/i18n-shop.js");
      const lg = body.lang === "es" ? "es" : "en";
      const names = soldOut.map((l) => productName(l.name, lg)).join(", ");
      return json({ error: lg === "es" ? `Agotado: ${names}. Quítalo del carrito para continuar.` : `Sold out: ${names}. Please remove it from your cart to continue.` }, 409);
    }

    const customer = await getSessionCustomer(sql, request);
    const pickup = isPickup(fulfillment);
    const shipping = { method: fulfillment, address: pickup ? null : body.address || null, city: pickup ? null : body.city || null, country, phone: body.phone || null };

    const rows = await sql`insert into orders
      (status, email, name, phone, shipping, items, subtotal_cents, discount_cents, shipping_cents,
       tax_cents, total_cents, currency, coupon_code, notes, customer_id, language, fulfillment_method)
      values ('pending_payment', ${email}, ${name}, ${body.phone || null}, ${JSON.stringify(shipping)},
        ${JSON.stringify(priced.lines)}, ${priced.subtotal_cents}, ${priced.discount_cents},
        ${priced.shipping_cents}, ${priced.tax_cents}, ${priced.total_cents}, ${priced.currency},
        ${priced.coupon?.code || null}, ${body.notes || null}, ${customer?.id || null},
        ${body.lang === "es" || body.lang === "en" ? body.lang : langFromRequest(request)}, ${pickup ? fulfillment : null})
      returning id`;
    const orderId = rows[0].id;

    // Decrement stock atomically for tracked products (low_stock as proxy for quantity if present)
    for (const l of priced.lines) {
      await sql`update products set low_stock = greatest(0, coalesce(low_stock,0) - ${l.qty})
                where woo_id = ${l.product_id} and low_stock is not null`;
    }

    if (cartId) await sql`update carts set items = '[]'::jsonb, coupon_code = null, updated_at = now() where id = ${cartId}`;

    // Order email. With Stripe configured, the receipt is sent by the webhook on
    // payment success instead, so we don't double-send here.
    if (!env.STRIPE_SECRET_KEY) {
      try {
        const { sendOrderEmail, sendStaffOrderAlert } = await import("../_lib/email.js");
        await sendOrderEmail(env, { orderId, email, name, priced, shipTo: { ...shipping, notes: body.notes || null } });
        await sendStaffOrderAlert(env, { orderId, email, name, priced, paid: false, shipping });
      } catch (_) {}
    }

    return json({ ok: true, order_id: orderId, total_cents: priced.total_cents, currency: priced.currency });
  } catch (e) {
    return json({ error: e.message }, 500);
  }
}
