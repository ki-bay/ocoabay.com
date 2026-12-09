// "Brindis de Equipo" — the 4 corporate Christmas gift emails (Spanish first, short English block).
// campaignEmail(n, { utm }) -> { subject, preheader, html }. Table layout + inline styles for mail clients;
// images are absolute ocoabay.com URLs. Pass `unsubscribe` (per-recipient signed link, see campaign.js)
// and an optional `greeting` line.
const SITE = "https://ocoabay.com";
const C = { wine: "#74181B", deep: "#5a1215", plum: "#6A2A2B", gold: "#E8C46A", cream: "#F8F5F2", sand: "#F1EBE4", ink: "#212121", muted: "#6b5f58", line: "#e3d8cd" };
const FONT = "Barlow,'Helvetica Neue',Helvetica,Arial,sans-serif";
const photo = (id, w = 1200) => `${SITE}/blog-img/${id}.jpg?w=${w}`;
const GIFTBOX = "1SsuRg_t1Y7KZ6NaXWzhIYlwomQqoNgdh"; // OcoaBay gift bag with French Colombard, KiBay and Rosé under the vine pergola (1552×2028, shown uncropped)
const PH = { can: "1bZdWOs04zx2XMZo2ee_Ni--C477Na0cu", toast: "1m9d572JqSdxjhhIc37PghNt0hmJCggOq", friends: "1U9SyoipMXTUhVs-nkCMA1frg0NKP3-o7", colombard: "1uMxc64Tl5Q5U639IhuaiSzlmwgzkeF4A" };
const WINES = [["KiBay", "Mango y chinola", "/wp-content/uploads/2026/01/Kibay-v2.webp"], ["French Colombard", "Blanco fresco", "/wp-content/uploads/2026/01/French-Colombard-v2.webp"], ["Rosé OcoaBay", "Elegante y fresco", "/wp-content/uploads/2026/01/Wine-Rose-02-v2.webp"]];

const EMAILS = {
  1: {
    subject: "Este año, regala a tu equipo un brindis hecho en RD",
    preheader: "Vino de la Bahía de Ocoa y KiBay Espumante para los regalos de Navidad de tu empresa.",
    hero: GIFTBOX, eyebrow: "Regalos corporativos · Navidad 2026",
    title: "Este año, regala a tu equipo un brindis hecho en RD",
    intro: "La canasta navideña es tradición. Este año, que el regalo de tu equipo sea vino de nuestro propio viñedo en la Bahía de Ocoa y KiBay Espumante de mango y chinola: algo que se comparte en la cena de Navidad.",
    wines: true,
    points: [["Cajas de vino", "Combina KiBay, French Colombard y Rosé, con precio por volumen."], ["Con tu logo", "Desde 300 unidades imprimimos tu logo y un mensaje para tu equipo."], ["Entrega a tu oficina", "Cotizamos la entrega según la cantidad."]],
    cta: "Pide tu cotización",
    en: ["This year, give your team a toast made in the DR", "Wine from our own vineyard on the Bay of Ocoa and KiBay sparkling (mango and passion fruit) as your company's Christmas gift. Volume pricing, delivery to your office, and your logo printed from 300 units.", "Request a quote"],
  },
  2: {
    subject: "¿Y si el regalo de tu equipo fuera un día en el viñedo?",
    preheader: "Tarjetas de regalo para el Tour de Vinos y fiestas de fin de año en OcoaBay.",
    hero: GIFTBOX, eyebrow: "Regalos corporativos · Navidad 2026",
    title: "Regala un día en el viñedo",
    intro: "Para equipos grandes o repartidos por el país, la mejor caja es la que no hay que enviar: una tarjeta de regalo para vivir OcoaBay. Y si prefieres celebrar juntos, trae a tu equipo a cerrar el año frente a la Bahía de Ocoa.",
    points: [["Tarjeta de regalo", "Tour de Vinos o Experiencia Completa: carro eléctrico entre las viñas, cata y Club House. Se usa cuando cada uno quiera."], ["Fiesta de fin de año", "Tour, cata, piscina infinita y un brindis con KiBay, para todo tu equipo."], ["O las dos cosas", "Cajas de vino para todos y un día en el viñedo para el equipo que lo merece."]],
    cta: "Cotiza tu regalo o tu evento", secondary: ["Ver la tarjeta de regalo", "/product/gift-card/"],
    en: ["Give a day at the vineyard", "A gift card for the Wine Tour or the Full Experience, nothing to ship and ideal for large teams. Or bring your whole team for a year-end party: tour, tasting, infinity pool and a KiBay toast on the bay.", "Get a quote"],
  },
  3: {
    subject: "Tu logo en el regalo de Navidad de tu equipo",
    preheader: "Desde 300 unidades personalizamos el regalo con tu logo y tu mensaje.",
    hero: GIFTBOX, eyebrow: "Regalos corporativos · Cómo funciona",
    title: "Tu logo, tu mensaje, nuestro vino",
    intro: "Desde 300 unidades imprimimos el logo de tu empresa y un mensaje para tu equipo. Así funciona:",
    steps: [["Cuéntanos", "Cuántos regalos, qué vinos y a dónde se entregan."], ["Recibe tu cotización", "Precio por volumen y costo de entrega, por correo."], ["Personaliza", "Tu logo y tu mensaje, desde 300 unidades."], ["Brinda", "Entregamos en tu oficina antes de las fiestas."]],
    wines: true,
    note: "Los pedidos con logo necesitan unos días extra de impresión: pide tu cotización con tiempo.",
    cta: "Pide tu cotización",
    en: ["Your logo, your message, our wine", "From 300 units we print your company logo and a message for your team. Tell us how many gifts and where to deliver, and we'll email you volume pricing and delivery cost. Orders with a logo need a few extra days, so ask early.", "Request a quote"],
  },
  4: {
    subject: "Última semana para los regalos de Navidad de tu equipo",
    preheader: "Pide tu cotización esta semana para entregar antes de las fiestas.",
    hero: GIFTBOX, eyebrow: "Última llamada",
    title: "Todavía estás a tiempo",
    intro: "Si aún no tienes el regalo de Navidad de tu equipo, esta es la semana. Escríbenos hoy y te enviamos la cotización con entrega. Y si ya no da tiempo para cajas, la tarjeta de regalo llega por correo al instante.",
    wines: true,
    points: [["Cajas de vino", "KiBay, French Colombard y Rosé, con precio por volumen."], ["Tarjeta de regalo", "Llega por correo: perfecta de último minuto."]],
    cta: "Pide tu cotización hoy", secondary: ["Comprar tarjeta de regalo", "/product/gift-card/"],
    en: ["There's still time", "This is the week to sort your team's Christmas gift. Request a quote today for gift boxes with delivery, or buy a gift card that arrives instantly by email.", "Request a quote today"],
  },
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const btn = (label, href) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${C.gold};border-radius:4px">
  <a href="${esc(href)}" style="display:inline-block;padding:15px 28px;font:700 17px ${FONT};color:${C.deep};text-decoration:none">${esc(label)} →</a></td></tr></table>`;

export function campaignEmail(n, { utm = `utm_source=email&utm_medium=email&utm_campaign=brindis-equipo&utm_content=e${n}`, greeting = "", unsubscribe = "#" } = {}) {
  const e = EMAILS[n];
  if (!e) throw new Error(`no campaign email ${n}`);
  const link = (path) => `${SITE}${path}${path.includes("?") ? "&" : "?"}${utm}`;
  const quote = link("/regalos-corporativos/") + "#cotizar";
  const quoteEn = link("/en/corporate-gifts/") + "#cotizar";
  const P = (t, style = "") => `<p style="margin:0 0 16px;font:400 17px/1.6 ${FONT};color:${C.ink};${style}">${t}</p>`;

  const wines = e.wines ? `<tr><td style="padding:8px 32px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    ${WINES.map(([name, sub, img], i) => `<td width="33%" valign="top" align="center" style="padding:0 ${i < 2 ? 8 : 0}px 0 ${i ? 8 : 0}px">
      <a href="${esc(link("/regalos-corporativos/"))}" style="text-decoration:none"><img src="${SITE}${img}" width="160" alt="${esc(name)}" style="display:block;width:100%;max-width:160px;height:auto;border-radius:4px;background:${C.sand}"></a>
      <div style="font:600 15px ${FONT};color:${C.ink};margin-top:10px">${esc(name)}</div><div style="font:400 13px ${FONT};color:${C.muted}">${esc(sub)}</div></td>`).join("")}
  </tr></table></td></tr>` : "";
  const points = e.points ? `<tr><td style="padding:16px 32px 4px">${e.points.map(([h, t]) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px"><tr><td style="border-left:3px solid ${C.gold};padding:2px 0 2px 14px">
      <div style="font:600 17px ${FONT};color:${C.wine}">${esc(h)}</div><div style="font:400 15px/1.5 ${FONT};color:${C.muted}">${esc(t)}</div></td></tr></table>`).join("")}</td></tr>` : "";
  const steps = e.steps ? `<tr><td style="padding:4px 32px 8px">${e.steps.map(([h, t], i) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:14px"><tr>
      <td valign="top" width="40"><div style="width:32px;height:32px;line-height:32px;border-radius:16px;background:${C.gold};color:${C.deep};text-align:center;font:700 16px ${FONT}">${i + 1}</div></td>
      <td valign="top" style="padding-left:10px"><div style="font:600 17px ${FONT};color:${C.ink}">${esc(h)}</div><div style="font:400 15px/1.5 ${FONT};color:${C.muted}">${esc(t)}</div></td></tr></table>`).join("")}</td></tr>` : "";

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(e.subject)}</title></head>
<body style="margin:0;padding:0;background:${C.sand}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(e.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.sand}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${C.cream};border-radius:6px;overflow:hidden">
  <tr><td align="center" style="background:${C.wine};padding:22px 24px"><a href="${esc(link("/"))}"><img src="${SITE}/wp-content/uploads/2025/06/logo-transparent.png" width="170" alt="OcoaBay" style="display:block;width:170px;height:auto"></a></td></tr>
  <tr><td><a href="${esc(quote)}"><img src="${photo(e.hero)}" width="600" alt="Bolsa de regalo OcoaBay con French Colombard, KiBay y Rosé" style="display:block;width:100%;height:auto"></a></td></tr>
  <tr><td style="padding:30px 32px 4px">
    <div style="font:500 13px ${FONT};letter-spacing:3px;text-transform:uppercase;color:${C.wine};margin-bottom:12px">${esc(e.eyebrow)}</div>
    <h1 style="margin:0 0 18px;font:300 32px/1.15 ${FONT};color:${C.wine}">${esc(e.title)}</h1>
    ${greeting ? P(esc(greeting)) : ""}${P(esc(e.intro))}
  </td></tr>
  ${steps}${wines}${points}
  ${e.note ? `<tr><td style="padding:4px 32px 4px">${P(esc(e.note), `font-size:15px;color:${C.muted}`)}</td></tr>` : ""}
  <tr><td style="padding:14px 32px 30px">${btn(e.cta, quote)}
    ${e.secondary ? `<div style="margin-top:14px"><a href="${esc(link(e.secondary[1]))}" style="font:600 15px ${FONT};color:${C.wine}">${esc(e.secondary[0])} →</a></div>` : ""}
    <div style="margin-top:14px;font:400 14px ${FONT};color:${C.muted}">O escríbenos a <a href="mailto:info@ocoabay.com" style="color:${C.wine}">info@ocoabay.com</a> · <a href="tel:+18498766563" style="color:${C.wine}">+1 (849) 876-6563</a> (llamadas · calls) · <a href="https://wa.me/18098661007" style="color:${C.wine}">WhatsApp +1 (809) 866-1007</a> (solo mensajes · messages only)</div></td></tr>
  <tr><td style="padding:24px 32px;background:${C.sand};border-top:1px solid ${C.line}">
    <div style="font:500 12px ${FONT};letter-spacing:2px;text-transform:uppercase;color:${C.muted};margin-bottom:8px">🇺🇸 In English</div>
    <div style="font:600 18px ${FONT};color:${C.wine};margin-bottom:6px">${esc(e.en[0])}</div>
    <div style="font:400 15px/1.55 ${FONT};color:${C.ink};margin-bottom:10px">${esc(e.en[1])}</div>
    <a href="${esc(quoteEn)}" style="font:600 15px ${FONT};color:${C.wine}">${esc(e.en[2])} →</a></td></tr>
  <tr><td align="center" style="background:${C.plum};padding:24px 24px 26px;font:400 13px/1.6 ${FONT};color:#FBEFE6">
    <img src="${SITE}/wp-content/uploads/2025/06/logo-transparent.png" width="110" alt="OcoaBay" style="display:block;width:110px;height:auto;margin:0 auto 10px">
    <div style="margin:0 0 14px;padding:0 0 14px;border-bottom:1px solid rgba(251,239,230,.25)">
      <div style="font:600 16px ${FONT};color:#FBEFE6">¿Fiesta de fin de año o evento de empresa? Celébralo en el viñedo, hasta 200 personas.</div>
      <a href="${esc(link("/eventos-corporativos/"))}" style="font:600 15px ${FONT};color:${C.gold}">Eventos corporativos en OcoaBay →</a>
      <div style="font:400 13px ${FONT};color:#FBEFE6;opacity:.8;margin-top:4px">Year-end party or team event? <a href="${esc(link("/en/corporate-events/"))}" style="color:${C.gold}">Corporate events at OcoaBay →</a></div>
    </div>
    Bahía de Ocoa, Azua · República Dominicana<br>
    <a href="${esc(link("/store/"))}" style="color:${C.gold}">Tienda</a> &nbsp;·&nbsp; <a href="https://www.instagram.com/ocoabayrd/" style="color:${C.gold}">Instagram</a> &nbsp;·&nbsp; <a href="mailto:info@ocoabay.com" style="color:${C.gold}">info@ocoabay.com</a> &nbsp;·&nbsp; <a href="tel:+18498766563" style="color:${C.gold}">+1 (849) 876-6563</a> (llamadas · calls)<br>
    <a href="https://wa.me/18098661007" style="color:${C.gold}">WhatsApp +1 (809) 866-1007</a> (solo mensajes · messages only)<br>
    <span style="opacity:.8">Venta solo a mayores de 18 años. Disfruta con responsabilidad. · Sold only to adults 18+.</span><br>
    <a href="${esc(unsubscribe)}" style="color:#FBEFE6;opacity:.75">Darme de baja · Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: e.subject, preheader: e.preheader, html };
}

export const CAMPAIGN_EMAILS = { 1: "2026-11-17", 2: "2026-11-24", 3: "2026-12-01", 4: "2026-12-08" };
