// Email abstraction — Brevo-backed. No-ops (logs) until BREVO_API_KEY is set,
// so the whole order/account flow works now and "lights up" the moment you add the key.

const FROM_NAME = "OcoaBay";
const FROM_EMAIL = "cs@ocoabay.com";
const money = (c, cur) => new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD" }).format((c || 0) / 100);
// Links in emails are generated async (webhooks, crons) with no "current page" to derive an
// origin from — PUBLIC_URL is the one place that says where the live site actually is right
// now. Set to https://test.ocoabay.com during testing; update to https://ocoabay.com at cutover.
const siteUrl = (env) => (env && env.PUBLIC_URL) || "https://ocoabay.com";

// Staff notifications (bookings, orders, cancellations, chat transcripts, quotes): To cs@ (CS_EMAIL),
// CC info@ocoabay.com plus any comma-separated STAFF_CC / extraCc addresses.
export function staffRecipients(env, extraCc = "") {
  const to = (env.CS_EMAIL || "cs@ocoabay.com").trim().toLowerCase();
  const cc = ["info@ocoabay.com", ...(env.STAFF_CC || "").split(","), ...extraCc.split(",")]
    .map((e) => e.trim().toLowerCase()).filter((e) => e && e !== to);
  return { to, cc: [...new Set(cc)] };
}

// Contact lines shared by every email footer: calls on the 849 line, WhatsApp (messages only) on 809.
export const CONTACT_HTML = (color) => `<a href="tel:+18498766563" style="color:${color}">+1 (849) 876-6563</a> (llamadas · calls) &middot;
  <a href="https://wa.me/18098661007" style="color:${color}">+1 (809) 866-1007</a> (WhatsApp, solo mensajes · messages only)`;

// cc/bcc: address or list. bccStaff: hidden copy to cs@ of an email sent to a customer.
export async function sendEmail(env, { to, cc, bcc, bccStaff, subject, html, replyTo, headers }) {
  const list = (v) => (v ? (Array.isArray(v) ? v : [v]) : []).map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  const toL = list(to), seen = new Set(toL);
  const uniq = (l) => l.filter((e) => !seen.has(e) && seen.add(e));
  const ccL = uniq(list(cc));
  const bccL = uniq([...list(bcc), ...(bccStaff ? [env.CS_EMAIL || "cs@ocoabay.com"] : [])].map((e) => e.toLowerCase()));
  if (!env.BREVO_API_KEY) {
    console.log(`[email:skipped no BREVO_API_KEY] to=${to} subject="${subject}"`);
    return { skipped: true };
  }
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: FROM_NAME, email: env.EMAIL_FROM || FROM_EMAIL },
      to: toL.map((email) => ({ email })),
      ...(ccL.length ? { cc: ccL.map((email) => ({ email })) } : {}),
      ...(bccL.length ? { bcc: bccL.map((email) => ({ email })) } : {}),
      subject,
      htmlContent: html,
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      ...(headers ? { headers } : {}),
    }),
  });
  return r.ok ? { ok: true } : { error: await r.text() };
}

// Brand tokens — kept in sync with public/assets/booking.css (:root vars).
const BRAND = { ocoa: "#74181B", ocoaD: "#5a1316", soft: "#f6ecec", bg: "#faf7f5", ink: "#212121", muted: "#7a7068", line: "#ece2e2" };
const FONT = "'Barlow',-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";

function layout(title, body) {
  return `<div style="background:${BRAND.bg};padding:32px 12px;font-family:${FONT}">
  <style>
    .ob-email-card table td{padding:6px 4px;border-bottom:1px solid ${BRAND.line};font-size:14px}
    .ob-email-card table tr:last-child td{border-bottom:0}
    @media(max-width:480px){.ob-email-card{padding:22px 18px !important}.ob-email-h{font-size:21px !important}.ob-email-card table td{font-size:13px}}
  </style>
  <div style="max-width:560px;margin:0 auto">
    <div style="text-align:center;padding-bottom:22px">
      <span style="font-family:${FONT};font-size:22px;font-weight:700;letter-spacing:.02em;color:${BRAND.ocoa};text-transform:uppercase">OcoaBay</span>
    </div>
    <div class="ob-email-card" style="background:#fff;border:1px solid ${BRAND.line};border-radius:16px;padding:32px 30px;box-shadow:0 6px 24px rgba(116,24,27,.06)">
      <h2 class="ob-email-h" style="color:${BRAND.ink};font-family:${FONT};font-weight:600;font-size:24px;letter-spacing:-.01em;margin:0 0 16px">${title}</h2>
      <div style="color:${BRAND.ink};font-family:${FONT};font-size:15px;line-height:1.55">${body}</div>
    </div>
    <div style="text-align:center;padding-top:22px">
      <p style="font-family:${FONT};font-size:12px;color:${BRAND.muted};margin:0">OcoaBay · Azua, Dominican Republic · <a href="https://ocoabay.com" style="color:${BRAND.muted}">ocoabay.com</a></p>
      <p style="font-family:${FONT};font-size:12px;color:${BRAND.muted};margin:6px 0 0">${CONTACT_HTML(BRAND.muted)}</p>
    </div>
  </div>
</div>`;
}

// Simple inquiry/request form (embedded on secondary content pages — beach/pool, garden, wellness,
// events — as a lighter "reserve interest" alternative to the full /book/ engine). No slot/payment
// linkage; a human always has to follow up manually, so the staff alert here is not optional.
export async function sendInquiryEmail(env, { name, email, experience, arrival, people }) {
  const body = `<p>We received your request for <strong>${experience || "an experience"}</strong>${arrival ? ` on ${arrival}` : ""}${people ? ` for ${people} guest(s)` : ""}. Our team will confirm by email shortly.</p>`;
  return sendEmail(env, { bccStaff: true, to: email, subject: "Your OcoaBay reservation request", html: layout(`Thank you, ${name}!`, body) });
}

export async function sendStaffInquiryAlert(env, { name, email, phone, experience, arrival, people, message }) {
  const { to, cc } = staffRecipients(env);
  const body = `<table style="width:100%;border-collapse:collapse">
      <tr><td>Experience</td><td align="right"><strong>${experience || "(not specified)"}</strong></td></tr>
      <tr><td>Requested date</td><td align="right">${arrival || "(not specified)"}</td></tr>
      <tr><td>Guests</td><td align="right">${people || "-"}</td></tr>
      <tr><td>Guest</td><td align="right">${name} — ${email}${phone ? " — " + phone : ""}</td></tr>
    </table>${message ? `<p style="margin-top:14px"><strong>Message:</strong> ${message}</p>` : ""}
    <p style="margin-top:16px;color:${BRAND.muted};font-size:13px">This came in via the simple reservation-request form, not the full booking engine — needs a human to follow up and arrange details.</p>
    <p style="margin-top:10px"><a href="${siteUrl(env)}/admin/" style="color:${BRAND.ocoa}">View in admin panel →</a></p>`;
  return sendEmail(env, { to, cc, subject: `New reservation request: ${name} — ${experience || "unspecified experience"}`, html: layout("New reservation request", body) });
}

export async function sendStaffOrderAlert(env, { orderId, email, name, priced, paid = false, sql = null, phone = null, shipping = null }) {
  if (sql && paid) { try { const { transcriptsForCustomer } = await import("./channels.js"); await transcriptsForCustomer(env, sql, { email, phone }); } catch (_) {} }
  const { to, cc } = staffRecipients(env);
  const rows = (priced.lines || []).map(
    (l) => `<tr><td>${l.name} × ${l.qty}</td><td align="right">${money(l.line_total_cents, priced.currency)}</td></tr>`
  ).join("");
  const { PICKUP } = await import("./fulfillment.js");
  const sh = shipping || {}, P = PICKUP[sh.method] && PICKUP[sh.method].en;
  const how = P ? `<p><strong>🛍️ ${P.label}</strong> — ${P.where}</p>`
    : `<p><strong>🚚 Delivery</strong>${[sh.address, sh.city, sh.country].filter(Boolean).length ? " — " + [sh.address, sh.city, sh.country].filter(Boolean).join(", ") : ""}</p>` +
      `<p style="font-size:13px">US$5 covers the Distrito Nacional only. If the address is in another province, confirm the extra Metro Pac / bus cost with the customer before shipping.</p>`;
  const body = `<p>${paid ? "Payment received — ready to fulfill." : "Order placed — no online payment yet, needs manual follow-up."}</p>${how}
    <table style="width:100%;border-collapse:collapse">${rows}
      <tr><td><strong>Total</strong></td><td align="right"><strong>${money(priced.total_cents, priced.currency)}</strong></td></tr>
    </table>
    <p style="margin-top:14px">Customer: ${name} — ${email}</p>
    <p style="margin-top:10px"><a href="${siteUrl(env)}/admin/" style="color:${BRAND.ocoa}">View in admin panel →</a></p>`;
  return sendEmail(env, { to, cc, subject: `New order${paid ? " (paid)" : ""}: ${name} — ${money(priced.total_cents, priced.currency)}`, html: layout("New shop order", body) });
}

// Customer order emails follow the language the order was placed in (orders.language).
export async function sendOrderEmail(env, { orderId, email, name, priced, paid = false, shipTo, lang = "en" }) {
  const es = lang === "es", ref = String(orderId).slice(0, 8);
  const { productName } = await import("./i18n-shop.js");
  const rows = (priced.lines || []).map(
    (l) => `<tr><td>${productName(l.name, lang)} × ${l.qty}</td><td align="right">${money(l.line_total_cents, priced.currency)}</td></tr>`
  ).join("");
  const intro = paid
    ? (es ? `<p>Gracias por tu pago: el pedido <strong>${ref}</strong> está confirmado y lo enviaremos pronto.</p>`
          : `<p>Thanks for your payment — order <strong>${ref}</strong> is confirmed and will be shipped soon.</p>`)
    : (es ? `<p>Recibimos tu pedido <strong>${ref}</strong>.</p>` : `<p>We've received your order <strong>${ref}</strong>.</p>`);
  const s = shipTo || {};
  const { PICKUP } = await import("./fulfillment.js");
  const P = PICKUP[s.method] && PICKUP[s.method][es ? "es" : "en"];
  const shipLines = [name, s.address, s.city, s.country, s.phone].filter(Boolean);
  const shipBlock = P
    ? `<p style="margin-top:16px"><strong>${es ? "Recogida" : "Pickup"}: ${P.label}</strong><br>${P.where}<br>${P.contact}<br>${es ? "Te avisaremos cuando tu pedido esté listo para recoger. Trae tu número de pedido." : "We'll let you know when your order is ready for pickup. Bring your order number."}</p>`
    : shipLines.length
    ? `<p style="margin-top:16px"><strong>${es ? "Enviar a" : "Shipping to"}:</strong><br>${shipLines.join("<br>")}</p>` +
      `<p style="font-size:13px;color:${BRAND.muted}">${es ? "El envío de US$5 aplica dentro del Distrito Nacional. Para otras provincias hay un costo adicional (Metro Pac o guagua) que te confirmaremos antes de enviar." : "The US$5 delivery fee covers the Distrito Nacional. Other provinces have an additional cost (Metro Pac or bus) that we'll confirm with you before shipping."}</p>`
    : "";
  const notesBlock = s.notes ? `<p style="margin-top:10px"><strong>${es ? "Notas" : "Notes"}:</strong> ${s.notes}</p>` : "";
  const html = layout(es ? `¡Gracias, ${name}!` : `Thank you, ${name}!`, `
    ${intro}
    <table style="width:100%;border-collapse:collapse">${rows}
      <tr><td><strong>Subtotal</strong></td><td align="right">${money(priced.subtotal_cents, priced.currency)}</td></tr>
      ${priced.discount_cents ? `<tr><td>${es ? "Descuento" : "Discount"}</td><td align="right">−${money(priced.discount_cents, priced.currency)}</td></tr>` : ""}
      <tr><td>${P ? (es ? "Recogida" : "Pickup") : es ? "Envío" : "Shipping"}</td><td align="right">${P ? (es ? "Gratis" : "Free") : money(priced.shipping_cents, priced.currency)}</td></tr>
      <tr><td>${es ? "Impuesto (ITBIS)" : "Tax"}</td><td align="right">${money(priced.tax_cents, priced.currency)}</td></tr>
      <tr><td><strong>Total</strong></td><td align="right"><strong>${money(priced.total_cents, priced.currency)}</strong></td></tr>
    </table>${shipBlock}${notesBlock}${chatButton(env, { lang, name, email, kind: "order", ref })}`);
  return sendEmail(env, { bccStaff: true, to: email, subject: es ? `Tu pedido OcoaBay ${ref}` : `Your OcoaBay order ${ref}`, html });
}

const FULFILLMENT_TEXT = {
  en: {
    pickup_ocoabay: "Your order is ready for pickup at OcoaBay.",
    pickup_santo_domingo: "Your order is ready for pickup at our Santo Domingo location — Calle Paseo de los Locutores.",
    customer_messenger: "Your order is ready — your messenger can collect it now.",
    bm_cargo: "Your order has shipped via BM Cargo.",
    default: "Your order is on its way.",
  },
  es: {
    pickup_ocoabay: "Tu pedido está listo para recoger en OcoaBay.",
    pickup_santo_domingo: "Tu pedido está listo para recoger en nuestro punto de Santo Domingo — Calle Paseo de los Locutores.",
    customer_messenger: "Tu pedido está listo: tu mensajero ya puede recogerlo.",
    bm_cargo: "Tu pedido fue enviado por BM Cargo.",
    default: "Tu pedido va en camino.",
  },
};

export async function sendShippedEmail(env, { orderId, email, name, tracking, fulfillmentMethod, lang = "en" }) {
  const es = lang === "es", ref = String(orderId).slice(0, 8), F = FULFILLMENT_TEXT[es ? "es" : "en"];
  const line = F[fulfillmentMethod] || F.default;
  const trackingHtml = tracking ? `<p style="margin-top:10px"><strong>${es ? "Seguimiento / referencia" : "Tracking / reference"}:</strong> ${tracking}</p>` : "";
  const body = `<p>${line}</p>${trackingHtml}<p style="margin-top:14px;color:${BRAND.muted};font-size:13px">${es ? "Pedido" : "Order"} ${ref}</p>`;
  return sendEmail(env, { bccStaff: true, to: email, subject: es ? `Tu pedido OcoaBay está listo — ${ref}` : `Your OcoaBay order is ready — ${ref}`, html: layout(es ? `¡Buenas noticias, ${name}!` : `Good news, ${name}!`, body) });
}

export async function sendRefundEmail(env, { orderId, email, name, amountCents, currency, lang = "en" }) {
  const es = lang === "es", ref = String(orderId).slice(0, 8);
  const body = es
    ? `<p>Reembolsamos <strong>${money(amountCents, currency)}</strong> del pedido ${ref}. Debería aparecer en tu método de pago original en 5 a 10 días hábiles, según tu banco.</p>`
    : `<p>We've refunded <strong>${money(amountCents, currency)}</strong> for order ${ref}. It should appear on your original payment method within 5-10 business days, depending on your bank.</p>`;
  return sendEmail(env, { bccStaff: true, to: email, subject: es ? `Reembolso confirmado — pedido ${ref}` : `Refund confirmed — order ${ref}`, html: layout(es ? `Hola, ${name}:` : `Hi ${name},`, body) });
}

export async function sendWelcomeEmail(env, { email, name }) {
  return sendEmail(env, { to: email, subject: "Welcome to OcoaBay", html: layout(`Welcome, ${name}!`, "<p>Your account is ready. You can now check out faster and track your orders.</p>") });
}

// Full Experience 3-course menu (shown in the confirmation email). TODO: replace the
// sample dishes with the real seasonal menu provided by OcoaBay.
const FULL_EXPERIENCE_MENU = {
  en: ["<strong>Starter:</strong> Farm garden salad with house vinaigrette",
       "<strong>Main:</strong> Wood-oven chef's selection (meat or fish)",
       "<strong>Dessert:</strong> Organic dessert of the day"],
  es: ["<strong>Entrada:</strong> Ensalada de la huerta con vinagreta de la casa",
       "<strong>Plato fuerte:</strong> Selección del chef al horno de leña (carne o pescado)",
       "<strong>Postre:</strong> Postre orgánico del día"],
};

const MAP_URL = "https://maps.google.com/maps?q=Bah%C3%ADa%20de%20Ocoa%2C%20Carretera%20Hatillo%20Palmar%20de%20Ocoa%2C%20Azua%2071003%2C%20Rep%C3%BAblica%20Dominicana";
// "Continue in chat" button — deep-links into the web chat widget pre-registered with the
// customer's name/email and tagged with the order/reservation reference, so they land straight
// in a conversation instead of re-explaining who they are. See public/assets/chat.js for the
// query-param handling and the conversations.reference column for how admin sees the tag.
function chatButton(env, { lang, name, email, kind, ref }) {
  const es = lang === "es";
  const params = new URLSearchParams({ chat: "1", kind: kind || "", ref: ref || "", name: name || "", email: email || "", lang: lang || "en" });
  const url = `${siteUrl(env)}/?${params.toString()}`;
  const label = es ? "Continuar en el chat →" : "Continue in chat →";
  return `<p style="text-align:center;margin:16px 0 0"><a href="${url}" style="display:inline-block;background:#fff;color:${BRAND.ocoa};border:1.5px solid ${BRAND.ocoa};padding:11px 24px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;font-family:${FONT}">${label}</a></p>`;
}

function directionsBlock(es) {
  return `<div style="background:#f6ecec;border-radius:10px;padding:16px 18px;margin:16px 0">
    <strong style="color:#74181B">${es ? "Cómo llegar" : "Getting here"}</strong>
    <p style="margin:8px 0 0">Bahía de Ocoa, Carretera Hatillo Palmar de Ocoa, Azua 71003, ${es ? "República Dominicana" : "Dominican Republic"}<br>
    <a href="${MAP_URL}">${es ? "Abrir en Google Maps" : "Open in Google Maps"}</a><br>
    ${es ? "Llamadas" : "Calls"}: <a href="tel:+18498766563">+1 (849) 876-6563</a> &middot; WhatsApp${es ? " (solo mensajes)" : " (messages only)"}: <a href="https://wa.me/18098661007">+1 (809) 866-1007</a></p>
    <p style="margin:8px 0 0;font-size:13px;color:#777">${es ? "Llega 10 minutos antes. Abierto sábados, domingos y feriados nacionales." : "Please arrive 10 minutes early. Open Saturday, Sunday, and Dominican Republic national holidays."}</p></div>`;
}

// Booking confirmation / request email. Loads the reservation + service + slot and renders EN/ES.
// For deposit bookings it includes the paid/balance breakdown + a "complete payment" link.
export async function sendBookingEmail(env, { sql, reservationId, arrange = false }) {
  const rows = await sql`select r.id, r.email, r.name, r.language, r.party_size, r.state,
    r.subtotal_cents, r.tax_cents, r.service_charge_cents, r.total_cents,
    r.deposit_cents, r.balance_cents, r.pay_currency, r.pay_mode,
    s.slug, s.name_en, s.name_es, s.config, a.starts_at
    from reservations r join services s on s.id = r.service_id join availability_slots a on a.id = r.slot_id
    where r.id = ${reservationId}`;
  if (!rows.length) return { error: "reservation not found" };
  const r = rows[0];
  const es = r.language === "es";
  const cur = "USD";
  const when = new Intl.DateTimeFormat(es ? "es-DO" : "en-US",
    { dateStyle: "full", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(r.starts_at));
  const svcName = es ? r.name_es : r.name_en;
  const cfg = r.config || {};

  const t = es ? {
    subj: `Tu reserva en OcoaBay — ${svcName}`,
    hi: `¡Gracias, ${r.name}!`,
    got: arrange ? "Hemos recibido tu solicitud de reserva." : "Tu reserva está confirmada.",
    exp: "Experiencia", when: "Fecha y hora", guests: "Huéspedes",
    subtotal: "Subtotal", itbis: "ITBIS (18%)", propina: "Propina Legal (10%)", total: "Total",
    arrange: "Te contactaremos para coordinar el pago.",
    clubhouse: "Pago por consumo en el lugar, sin consumo mínimo. Uso de piscina y Club House 11:00–18:30.",
    menu: "Menú de 3 tiempos (sujeto a disponibilidad de temporada):",
    policy: "Política: reprogramación permitida hasta 72 h antes. Reembolso automático y sin preguntas si cancelas antes de las 9:00am (hora de RD) del día de la excursión; después de esa hora no aplica reembolso.",
    cancel: "Cancelar reserva",
  } : {
    subj: `Your OcoaBay reservation — ${svcName}`,
    hi: `Thank you, ${r.name}!`,
    got: arrange ? "We've received your reservation request." : "Your reservation is confirmed.",
    exp: "Experience", when: "Date & time", guests: "Guests",
    subtotal: "Subtotal", itbis: "ITBIS (18%)", propina: "Legal Tip (10%)", total: "Total",
    arrange: "We'll contact you to arrange payment.",
    clubhouse: "Pay by consumption on-site, no minimum spend. Pool & Club House use 11:00–18:30.",
    menu: "3-course menu (subject to seasonal availability):",
    policy: "Policy: reschedule allowed up to 72h before. Automatic, no-questions-asked refund if you cancel before 9:00am (DR time) on the day of the excursion; no refund after that time.",
    cancel: "Cancel reservation",
  };

  let body = `<p>${t.got}</p>
    <table style="width:100%;border-collapse:collapse">
      <tr><td>${t.exp}</td><td align="right"><strong>${svcName}</strong></td></tr>
      <tr><td>${t.when}</td><td align="right">${when}</td></tr>
      <tr><td>${t.guests}</td><td align="right">${r.party_size}</td></tr>
    </table>`;

  if (r.total_cents > 0) {
    body += `<table style="width:100%;border-collapse:collapse;margin-top:10px">
      <tr><td>${t.subtotal}</td><td align="right">${money(r.subtotal_cents, cur)}</td></tr>
      ${r.tax_cents ? `<tr><td>${t.itbis}</td><td align="right">${money(r.tax_cents, cur)}</td></tr>` : ""}
      ${r.service_charge_cents ? `<tr><td>${t.propina}</td><td align="right">${money(r.service_charge_cents, cur)}</td></tr>` : ""}
      <tr><td><strong>${t.total}</strong></td><td align="right"><strong>${money(r.total_cents, cur)}</strong></td></tr>
    </table>`;
  }

  // Paid / balance breakdown (deposit bookings) + complete-payment link
  if (r.pay_mode && r.total_cents > 0) {
    const paidLabel = r.pay_mode === "deposit" ? (es ? "Pagado (depósito 25%)" : "Paid (25% deposit)") : (es ? "Pagado (completo)" : "Paid (in full)");
    const curNote = r.pay_currency === "DOP" ? (es ? " (en DOP)" : " (in DOP)") : "";
    body += `<table style="width:100%;border-collapse:collapse;margin-top:6px">
      <tr><td>${paidLabel}${curNote}</td><td align="right">${money(r.deposit_cents, cur)}</td></tr>
      ${r.balance_cents > 0 ? `<tr><td><strong>${es ? "Saldo pendiente" : "Balance due"}</strong></td><td align="right"><strong>${money(r.balance_cents, cur)}</strong></td></tr>` : ""}
    </table>`;
    if (r.balance_cents > 0) {
      const payUrl = `${siteUrl(env)}/pay/?reservation=${r.id}&lang=${r.language}`;
      body += `<p style="margin-top:12px">${es ? "Por favor completa el 75% restante <strong>antes de tu llegada</strong>:" : "Please complete the remaining 75% <strong>before your arrival</strong>:"}</p>
        <p style="text-align:center;margin:16px 0"><a href="${payUrl}" style="background:#74181B;color:#fff;padding:13px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600">${es ? "Completar pago" : "Complete payment"}</a></p>`;
    }
  }

  body += directionsBlock(es);

  if (cfg.menu_in_email) {
    const items = (es ? FULL_EXPERIENCE_MENU.es : FULL_EXPERIENCE_MENU.en).map((i) => `<li>${i}</li>`).join("");
    body += `<p style="margin-top:14px">${t.menu}</p><ul>${items}</ul>`;
  }
  if (r.slug === "club-house") body += `<p style="margin-top:14px">${t.clubhouse}</p>`;
  if (arrange) body += `<p>${t.arrange}</p>`;
  body += `<p style="font-size:13px;color:#777;margin-top:14px">${t.policy}</p>`;
  if (!["cancelled", "completed", "expired"].includes(r.state)) {
    const cancelUrl = `${siteUrl(env)}/cancel/?reservation=${r.id}&lang=${r.language}`;
    body += `<p style="margin-top:10px"><a href="${cancelUrl}" style="color:#a01a1f;font-size:13px">${t.cancel} →</a></p>`;
  }
  body += chatButton(env, { lang: r.language, name: r.name, email: r.email, kind: "reservation", ref: String(r.id).slice(0, 8) });

  return sendEmail(env, { bccStaff: true, to: r.email, subject: t.subj, html: layout(t.hi, body) });
}

// Staff-side notification — fires the moment a booking is confirmed (paid or club-house) or
// falls back to manual "arrange payment" (which needs a human to follow up and collect payment).
// Internal email, always English: To cs@, CC info@ocoabay.com (+ STAFF_CC), see staffRecipients().
export async function sendStaffBookingAlert(env, { sql, reservationId, arrange = false }) {
  const rows = await sql`select r.id, r.name, r.email, r.phone, r.party_size, r.language,
    r.total_cents, r.deposit_cents, r.balance_cents, r.pay_currency, r.pay_mode, r.details,
    s.name_en, a.starts_at
    from reservations r join services s on s.id = r.service_id join availability_slots a on a.id = r.slot_id
    where r.id = ${reservationId}`;
  if (!rows.length) return;
  const r = rows[0];
  const when = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(r.starts_at));
  const paidStatus = arrange
    ? `<span style="color:#b45309;font-weight:600">NEEDS FOLLOW-UP — payment not collected online, contact guest to arrange payment</span>`
    : r.pay_mode === "deposit"
      ? `Deposit paid: ${money(r.deposit_cents)} · Balance due before arrival: <strong>${money(r.balance_cents)}</strong>`
      : r.total_cents > 0 ? `Paid in full: ${money(r.total_cents)}` : `No payment required (pay on-site)`;
  const details = r.details && typeof r.details === "object" ? r.details : {};
  const notes = details.message ? `<p><strong>Guest note:</strong> ${details.message}</p>` : "";
  const { to, cc } = staffRecipients(env);
  const body = `<table style="width:100%;border-collapse:collapse">
      <tr><td>Experience</td><td align="right"><strong>${r.name_en}</strong></td></tr>
      <tr><td>Date &amp; time</td><td align="right">${when}</td></tr>
      <tr><td>Guests</td><td align="right">${r.party_size}</td></tr>
      <tr><td>Guest</td><td align="right">${r.name} — ${r.email}${r.phone ? " — " + r.phone : ""}</td></tr>
      <tr><td>Language</td><td align="right">${r.language === "es" ? "Spanish" : "English"}</td></tr>
      <tr><td>Payment</td><td align="right">${paidStatus}</td></tr>
    </table>${notes}
    <p style="margin-top:16px"><a href="${siteUrl(env)}/admin/" style="color:#74181B">View in admin panel →</a></p>`;
  // The customer may have come from a chat: send that chat's transcript now, marked "Booked".
  try { const { transcriptsForCustomer } = await import("./channels.js"); await transcriptsForCustomer(env, sql, { email: r.email, phone: r.phone }); } catch (_) {}
  return sendEmail(env, {
    to, cc,
    subject: `${arrange ? "⚠ Needs payment follow-up" : "New booking"}: ${r.name} — ${r.name_en} (${new Date(r.starts_at).toISOString().slice(0, 10)})`,
    html: layout("New reservation", body),
  });
}

// Staff alert when a guest started an online payment but it never went through (expired after 60 min
// by the holds sweeper). Also goes to PAYMENT_ALERT_CC (default info@babulashots.pl). Returns false when skipped: the same guest has a newer booking attempt.
export async function sendStaffPaymentFailedAlert(env, { sql, reservationId, reason }) {
  const rows = await sql`select r.id, r.name, r.email, r.phone, r.party_size, r.total_cents, r.deposit_cents, r.pay_mode, r.pay_currency, r.created_at,
    s.name_en, a.starts_at,
    (select count(*)::int from reservations x where lower(x.email) = lower(r.email) and x.created_at > r.created_at) newer,
    (select count(*)::int from reservations x where lower(x.email) = lower(r.email) and x.created_at > r.created_at - interval '7 days' and x.created_at <= r.created_at) attempts
    from reservations r join services s on s.id = r.service_id join availability_slots a on a.id = r.slot_id
    where r.id = ${reservationId}`;
  if (!rows.length || rows[0].newer > 0) return false;
  const r = rows[0];
  const when = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(r.starts_at));
  const tel = (r.phone || "").replace(/[^\d+]/g, "");
  const body = `<p style="color:#b45309;font-weight:600">The guest tried to book and pay online, but the payment did not go through. The booking expired and the seats were released. Please contact them to help complete it.</p>
    <table style="width:100%;border-collapse:collapse">
      <tr><td>Experience</td><td align="right"><strong>${r.name_en}</strong></td></tr>
      <tr><td>Date &amp; time</td><td align="right">${when}</td></tr>
      <tr><td>Guests</td><td align="right">${r.party_size}</td></tr>
      <tr><td>Guest</td><td align="right">${r.name} — ${r.email}${r.phone ? ` — <a href="tel:${tel}" style="color:${BRAND.ocoa}">${r.phone}</a>` : ""}</td></tr>
      <tr><td>Tried to pay</td><td align="right">${money(r.pay_mode === "deposit" ? r.deposit_cents : r.total_cents)}${r.pay_mode === "deposit" ? " (25% deposit)" : ""}${r.pay_currency === "DOP" ? " in DOP" : ""} · total ${money(r.total_cents)}</td></tr>
      <tr><td>Attempts (7 days)</td><td align="right">${r.attempts}</td></tr>
      ${reason ? `<tr><td>Why it failed</td><td align="right">${String(reason).replace(/</g, "&lt;")}</td></tr>` : ""}
    </table>
    <p style="margin-top:16px"><a href="${siteUrl(env)}/admin/" style="color:${BRAND.ocoa}">View in admin panel →</a></p>`;
  const res = await sendEmail(env, {
    ...staffRecipients(env, env.PAYMENT_ALERT_CC || "info@babulashots.pl"),
    replyTo: r.email,
    subject: `⚠ Payment not completed: ${r.name} — ${r.name_en} (${new Date(r.starts_at).toISOString().slice(0, 10)})`,
    html: layout("Payment not completed", body),
  });
  return !!(res && (res.ok || res.skipped));
}

// Customer-facing cancellation confirmation — reflects whether the automatic same-day-before-9am
// refund applied, or the standard no-refund-after-cutoff policy.
export async function sendCancellationEmail(env, { reservationId, email, name, language, refunded, amountCents, currency }) {
  const es = language === "es";
  const body = refunded
    ? `<p>${es ? "Tu reserva ha sido cancelada y hemos procesado un reembolso automático de" : "Your reservation has been cancelled and we've processed an automatic refund of"} <strong>${money(amountCents, currency)}</strong>. ${es ? "Debería aparecer en tu método de pago original en 5-10 días hábiles." : "It should appear on your original payment method within 5-10 business days."}</p>`
    : `<p>${es ? "Tu reserva ha sido cancelada." : "Your reservation has been cancelled."} ${es ? "Como se solicitó después de las 9:00am (hora de RD) del día de la excursión, no aplica reembolso según nuestra política." : "As this was after the 9:00am (DR time) cutoff on the day of the excursion, no refund applies per our policy."}</p>`;
  return sendEmail(env, { bccStaff: true, to: email, subject: es ? `Reserva cancelada — ${String(reservationId).slice(0, 8)}` : `Reservation cancelled — ${String(reservationId).slice(0, 8)}`, html: layout(es ? `Hola, ${name}` : `Hi ${name}`, body) });
}

export async function sendStaffCancellationAlert(env, { reservationId, name, email, refunded, amountCents, currency }) {
  const { to, cc } = staffRecipients(env);
  const body = `<p>${name} (${email}) cancelled reservation ${String(reservationId).slice(0, 8)}.</p>
    <p>${refunded ? `Automatic refund issued: <strong>${money(amountCents, currency)}</strong> (before the 9am same-day cutoff).` : "No refund — cancelled after the 9am same-day cutoff."}</p>
    <p style="margin-top:10px"><a href="${siteUrl(env)}/admin/" style="color:${BRAND.ocoa}">View in admin panel →</a></p>`;
  return sendEmail(env, { to, cc, subject: `Cancellation${refunded ? " + refund" : ""}: ${name}`, html: layout("Reservation cancelled", body) });
}

// Sent when the remaining balance is paid in full.
export async function sendBalancePaidEmail(env, { sql, reservationId }) {
  const rows = await sql`select r.email, r.name, r.language, r.party_size, a.starts_at, s.name_en, s.name_es
    from reservations r join services s on s.id = r.service_id join availability_slots a on a.id = r.slot_id where r.id = ${reservationId}`;
  if (!rows.length) return;
  const r = rows[0]; const es = r.language === "es";
  const svcName = es ? r.name_es : r.name_en;
  const when = new Intl.DateTimeFormat(es ? "es-DO" : "en-US", { dateStyle: "full", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(r.starts_at));
  const body = `<p>${es ? "Hemos recibido tu pago final. ¡Tu reserva está totalmente pagada!" : "We've received your final payment. Your reservation is fully paid!"}</p>
    <table style="width:100%;border-collapse:collapse">
      <tr><td>${es ? "Experiencia" : "Experience"}</td><td align="right"><strong>${svcName}</strong></td></tr>
      <tr><td>${es ? "Fecha y hora" : "Date & time"}</td><td align="right">${when}</td></tr>
      <tr><td>${es ? "Huéspedes" : "Guests"}</td><td align="right">${r.party_size}</td></tr>
    </table>${directionsBlock(es)}`;
  return sendEmail(env, { bccStaff: true, to: r.email, subject: es ? "Pago completado — OcoaBay" : "Payment complete — OcoaBay", html: layout(es ? `¡Gracias, ${r.name}!` : `Thank you, ${r.name}!`, body) });
}

async function loadResv(sql, id) {
  const rows = await sql`select r.email, r.name, r.language, r.party_size, a.starts_at,
    s.name_en, s.name_es from reservations r join services s on s.id = r.service_id
    join availability_slots a on a.id = r.slot_id where r.id = ${id}`;
  return rows[0] || null;
}

// Payment link (CS-initiated booking) — bilingual, with a clear pay button.
export async function sendPaymentLink(env, { sql, reservationId, url }) {
  const rows = await sql`select r.email, r.name, r.language, r.party_size, r.subtotal_cents, r.tax_cents,
    r.service_charge_cents, r.total_cents, a.starts_at, s.name_en, s.name_es
    from reservations r join services s on s.id = r.service_id join availability_slots a on a.id = r.slot_id
    where r.id = ${reservationId}`;
  if (!rows.length) return;
  const r = rows[0]; const es = r.language === "es"; const cur = "USD";
  const svcName = es ? r.name_es : r.name_en;
  const when = new Intl.DateTimeFormat(es ? "es-DO" : "en-US", { dateStyle: "full", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(r.starts_at));
  const t = es
    ? { subj: "Completa tu reserva en OcoaBay", hi: `¡Hola, ${r.name}!`, intro: "Tu reserva está lista. Completa el pago de forma segura para confirmarla:",
        exp: "Experiencia", when: "Fecha y hora", guests: "Huéspedes", total: "Total", itbis: "ITBIS (18%)", propina: "Propina Legal (10%)", sub: "Subtotal",
        pay: "Pagar ahora", policy: "Reprogramación hasta 72 h antes. Reembolso automático y sin preguntas si cancelas antes de las 9:00am (hora de RD) del día de la excursión." }
    : { subj: "Complete your OcoaBay booking", hi: `Hi ${r.name}!`, intro: "Your reservation is ready. Complete payment securely to confirm it:",
        exp: "Experience", when: "Date & time", guests: "Guests", total: "Total", itbis: "ITBIS (18%)", propina: "Legal Tip (10%)", sub: "Subtotal",
        pay: "Pay now", policy: "Reschedule allowed up to 72h before. Automatic, no-questions-asked refund if you cancel before 9:00am (DR time) on the day of the excursion." };
  const body = `<p>${t.intro}</p>
    <table style="width:100%;border-collapse:collapse;margin:8px 0">
      <tr><td>${t.exp}</td><td align="right"><strong>${svcName}</strong></td></tr>
      <tr><td>${t.when}</td><td align="right">${when}</td></tr>
      <tr><td>${t.guests}</td><td align="right">${r.party_size}</td></tr>
      <tr><td>${t.sub}</td><td align="right">${money(r.subtotal_cents, cur)}</td></tr>
      ${r.tax_cents ? `<tr><td>${t.itbis}</td><td align="right">${money(r.tax_cents, cur)}</td></tr>` : ""}
      ${r.service_charge_cents ? `<tr><td>${t.propina}</td><td align="right">${money(r.service_charge_cents, cur)}</td></tr>` : ""}
      <tr><td><strong>${t.total}</strong></td><td align="right"><strong>${money(r.total_cents, cur)}</strong></td></tr>
    </table>
    <p style="text-align:center;margin:22px 0"><a href="${url}" style="background:${BRAND.ocoa};color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600;font-family:${FONT}">${t.pay}</a></p>
    <p style="font-size:12px;color:#999">${t.policy}</p>`;
  return sendEmail(env, { to: r.email, subject: t.subj, html: layout(t.hi, body) });
}

// Reminder ~24-48h before the experience.
export async function sendBookingReminder(env, { sql, reservationId }) {
  const r = await loadResv(sql, reservationId); if (!r) return;
  const es = r.language === "es";
  const svcName = es ? r.name_es : r.name_en;
  const when = new Intl.DateTimeFormat(es ? "es-DO" : "en-US", { dateStyle: "full", timeStyle: "short", timeZone: "America/Santo_Domingo" }).format(new Date(r.starts_at));
  const subj = es ? `Recordatorio: tu reserva en OcoaBay` : `Reminder: your OcoaBay reservation`;
  const hi = es ? `¡Te esperamos, ${r.name}!` : `See you soon, ${r.name}!`;
  const body = es
    ? `<p>Este es un recordatorio de tu reserva para <strong>${svcName}</strong>.</p><p><strong>${when}</strong> · ${r.party_size} huésped(es)</p><p>Llega 10 minutos antes. ¿Necesitas reprogramar? Solo es posible con más de 72 h de antelación.</p>`
    : `<p>A friendly reminder of your reservation for <strong>${svcName}</strong>.</p><p><strong>${when}</strong> · ${r.party_size} guest(s)</p><p>Please arrive 10 minutes early. Need to reschedule? Only possible more than 72h ahead.</p>`;
  return sendEmail(env, { to: r.email, subject: subj, html: layout(hi, body) });
}

// Thank-you + review request after the visit.
export async function sendThankYou(env, { sql, reservationId }) {
  const r = await loadResv(sql, reservationId); if (!r) return;
  const es = r.language === "es";
  const svcName = es ? r.name_es : r.name_en;
  const subj = es ? `¡Gracias por visitar OcoaBay!` : `Thank you for visiting OcoaBay!`;
  const hi = es ? `¡Gracias, ${r.name}!` : `Thank you, ${r.name}!`;
  const body = es
    ? `<p>Esperamos que hayas disfrutado <strong>${svcName}</strong>. Nos encantaría conocer tu opinión — ¿nos dejas una reseña en Google?</p><p>¡Vuelve pronto! Reserva en <a href="${siteUrl(env)}/book/">${siteUrl(env).replace(/^https?:\/\//, "")}/book</a>.</p>`
    : `<p>We hope you enjoyed <strong>${svcName}</strong>. We'd love your feedback — would you leave us a Google review?</p><p>Come back soon! Book at <a href="${siteUrl(env)}/book/">${siteUrl(env).replace(/^https?:\/\//, "")}/book</a>.</p>`;
  return sendEmail(env, { to: r.email, subject: subj, html: layout(hi, body) });
}
