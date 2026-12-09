// Corporate landings rendered inside the site shell like the blog, each with a quote form that posts to
// /api/corporate-quote (stored in submissions + emailed to info@ocoabay.com):
//   gifts  ("Brindis de Equipo")  ES /regalos-corporativos/  ·  EN /en/corporate-gifts/
//   events (company events at the winery)  ES /eventos-corporativos/  ·  EN /en/corporate-events/
// Delivery, volume pricing and event packages are quoted per request, so the pages sell the idea and
// collect the request; single bottles and gift cards link straight to the shop.
import { renderShell } from "./blog.js";

const SITE = "https://ocoabay.com";
const PATHS = { gifts: { es: "/regalos-corporativos/", en: "/en/corporate-gifts/" }, events: { es: "/eventos-corporativos/", en: "/en/corporate-events/" } };
const img = (id, w = 1200) => `/blog-img/${id}.jpg?w=${w}`;
const HERO = "1DC_TygCMFs3ctCVJ7bsPUbK-Csr6xSb9"; // OcoaBay gift bag with French Colombard, KiBay and Rosé on a barrel (724×1086, shown uncropped)
const TEAM = "1m9d572JqSdxjhhIc37PghNt0hmJCggOq"; // friends toasting with KiBay
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const T = {
  es: {
    title: "Regalos corporativos de Navidad | Vino dominicano y KiBay Espumante | OcoaBay",
    desc: "Regala a tu equipo vino hecho en la Bahía de Ocoa: KiBay Espumante (mango y chinola), French Colombard y Rosé. Logo personalizado desde 300 unidades. Pide tu cotización.",
    hero: HERO, stepsImg: TEAM,
    eyebrow: "Regalos corporativos · Navidad 2026",
    h1: "Este año, regala a tu equipo un brindis hecho en RD",
    lede: "Vino de nuestro viñedo en la Bahía de Ocoa y KiBay Espumante de mango y chinola. Un regalo que se comparte en la cena de Navidad, no otra canasta más.",
    ctaQuote: "Pide tu cotización", ctaShop: "Ver la tienda",
    whyTitle: "Por qué OcoaBay",
    why: [
      ["Hecho en la Bahía de Ocoa", "Uvas y frutas tropicales de nuestro propio viñedo, a 1.5 h de Santo Domingo. Un regalo con historia dominicana."],
      ["Para brindar, no para guardar", "KiBay Espumante en lata, bien fría, y vinos para la mesa de Nochebuena. Se disfruta en familia."],
      ["Con el logo de tu empresa", "Desde 300 unidades imprimimos tu logo y un mensaje personalizado para tu equipo."],
    ],
    proof: "Bancos, constructoras y consultoras ya regalaron vino OcoaBay a sus equipos la Navidad pasada.",
    winesTitle: "Los vinos",
    wines: [
      { slug: "kibay", name: "KiBay Espumante", note: "Mango y chinola, fermentado, no saborizado. Tropical, fresco y con un toque de acidez.", img: "/wp-content/uploads/2026/01/Kibay-v2.webp" },
      { slug: "french-colombard", name: "French Colombard", note: "Blanco fresco y brillante: manzana verde, cítricos y un toque tropical.", img: "/wp-content/uploads/2026/01/French-Colombard-v2.webp" },
      { slug: "rose", name: "Rosé OcoaBay", note: "Limpio y elegante, con notas suaves de frutos rojos y un final refrescante.", img: "/wp-content/uploads/2026/01/Wine-Rose-02-v2.webp" },
    ],
    shopLink: "Ver en la tienda", quoteOnly: "Disponible para pedidos corporativos",
    waysTitle: "Tres formas de regalar",
    ways: [
      ["Cajas de vino", "Combina KiBay, French Colombard y Rosé como prefieras, con mermeladas y miel artesanal de la finca. Precio por volumen según la cantidad.", "#cotizar", "Cotizar cajas"],
      ["Regala un día en el viñedo", "Tarjeta de regalo para el Tour de Vinos o la Experiencia Completa: carro eléctrico entre las viñas, cata y Club House. Sin envíos, ideal para equipos grandes.", "/product/gift-card/", "Ver tarjeta de regalo"],
      ["Fiesta de fin de año en OcoaBay", "Trae a tu equipo: tour, cata, piscina infinita y un brindis con KiBay frente a la bahía.", "/eventos-corporativos/", "Ver eventos en el viñedo"],
    ],
    stepsTitle: "Cómo funciona",
    steps: [
      ["Cuéntanos", "Cuántos regalos, qué vinos y a dónde se entregan."],
      ["Recibe tu cotización", "Te enviamos precio por volumen y costo de entrega por correo desde info@ocoabay.com."],
      ["Personaliza", "Desde 300 unidades, tu logo y un mensaje impresos para tu equipo."],
      ["Brinda", "Entregamos a tu oficina para que lleguen antes de las fiestas."],
    ],
    deadline: "Para entregar antes de Navidad, pide tu cotización con tiempo: los pedidos con logo necesitan unos días extra de impresión.",
    formTitle: "Pide tu cotización",
    formLede: "Te respondemos por correo con precio y entrega. También puedes escribirnos a",
    f: { company: "Empresa", name: "Tu nombre", email: "Correo", phone: "Teléfono / WhatsApp", qty: "¿Cuántos regalos?", interest: "Me interesa", city: "Ciudad de entrega", date: "¿Para cuándo?", logo: "Quiero mi logo impreso (desde 300 unidades)", message: "Algo más que debamos saber", send: "Enviar solicitud", sending: "Enviando…", ok: "¡Recibido! Te escribimos pronto desde info@ocoabay.com.", err: "No se pudo enviar. Revisa el correo y vuelve a intentar, o escríbenos a info@ocoabay.com." },
    interests: [["kibay", "KiBay Espumante"], ["french-colombard", "French Colombard"], ["rose", "Rosé"], ["mix", "Caja mixta"], ["gift-card", "Tarjeta de regalo / experiencia"], ["event", "Fiesta de fin de año en el viñedo"]],
    qtyOpts: ["10–49", "50–99", "100–299", "300–999", "1000+"],
    legal: "Venta solo a mayores de 18 años. Disfruta con responsabilidad.",
    other: "Read in English",
  },
  en: {
    title: "Corporate Christmas gifts | Dominican wine and KiBay sparkling | OcoaBay",
    desc: "Give your team wine made on the Bay of Ocoa: KiBay sparkling (mango and passion fruit), French Colombard and Rosé. Custom logo from 300 units. Request a quote.",
    hero: HERO, stepsImg: TEAM,
    eyebrow: "Corporate gifts · Christmas 2026",
    h1: "This year, give your team a toast made in the Dominican Republic",
    lede: "Wine from our vineyard on the Bay of Ocoa and KiBay sparkling wine with mango and passion fruit. A gift that gets shared at Christmas dinner, not another gift basket.",
    ctaQuote: "Request a quote", ctaShop: "Visit the shop",
    whyTitle: "Why OcoaBay",
    why: [
      ["Made on the Bay of Ocoa", "Grapes and tropical fruit from our own vineyard, 90 minutes from Santo Domingo. A gift with a Dominican story."],
      ["Made for toasting", "KiBay sparkling in a can, served ice-cold, and wines for the Christmas Eve table. Enjoyed with family."],
      ["With your company logo", "From 300 units we print your logo and a personal message for your team."],
    ],
    proof: "Banks, construction firms and consultancies gave OcoaBay wine to their teams last Christmas.",
    winesTitle: "The wines",
    wines: [
      { slug: "kibay", name: "KiBay Sparkling", note: "Mango and passion fruit, fermented, not flavored. Tropical, fresh and lightly crisp.", img: "/wp-content/uploads/2026/01/Kibay-v2.webp" },
      { slug: "french-colombard", name: "French Colombard", note: "A bright, crisp white: green apple, citrus and a tropical touch.", img: "/wp-content/uploads/2026/01/French-Colombard-v2.webp" },
      { slug: "rose", name: "OcoaBay Rosé", note: "Clean and elegant, with subtle red-berry notes and a refreshing finish.", img: "/wp-content/uploads/2026/01/Wine-Rose-02-v2.webp" },
    ],
    shopLink: "See in the shop", quoteOnly: "Available for corporate orders",
    waysTitle: "Three ways to give",
    ways: [
      ["Wine gift boxes", "Mix KiBay, French Colombard and Rosé as you like, with artisanal jams and honey from the estate. Volume pricing by quantity.", "#cotizar", "Quote gift boxes"],
      ["Give a day at the vineyard", "A gift card for the Wine Tour or the Full Experience: electric cart through the vines, tasting and the Club House. Nothing to ship, ideal for large teams.", "/product/gift-card/", "See the gift card"],
      ["Year-end party at OcoaBay", "Bring your team: tour, tasting, infinity pool and a KiBay toast overlooking the bay.", "/en/corporate-events/", "See events at the vineyard"],
    ],
    stepsTitle: "How it works",
    steps: [
      ["Tell us", "How many gifts, which wines and where to deliver."],
      ["Get your quote", "We email volume pricing and delivery cost from info@ocoabay.com."],
      ["Personalize", "From 300 units, your logo and a message printed for your team."],
      ["Toast", "We deliver to your office in time for the holidays."],
    ],
    deadline: "To deliver before Christmas, request your quote early: orders with a logo need a few extra days for printing.",
    formTitle: "Request a quote",
    formLede: "We reply by email with pricing and delivery. You can also write to",
    f: { company: "Company", name: "Your name", email: "Email", phone: "Phone / WhatsApp", qty: "How many gifts?", interest: "I'm interested in", city: "Delivery city", date: "Needed by", logo: "I want my logo printed (from 300 units)", message: "Anything else we should know", send: "Send request", sending: "Sending…", ok: "Received! We'll write to you soon from info@ocoabay.com.", err: "Couldn't send. Check your email address and try again, or write to info@ocoabay.com." },
    interests: [["kibay", "KiBay Sparkling"], ["french-colombard", "French Colombard"], ["rose", "Rosé"], ["mix", "Mixed box"], ["gift-card", "Gift card / experience"], ["event", "Year-end party at the vineyard"]],
    qtyOpts: ["10–49", "50–99", "100–299", "300–999", "1000+"],
    legal: "Sold only to adults 18+. Please enjoy responsibly.",
    other: "Leer en español",
  },
};

// Company events at the winery — same layout, no photos yet (the hero is text-only until we pick one).
const EV = {
  es: {
    title: "Eventos corporativos en el viñedo | Fiestas de fin de año y team building | OcoaBay",
    desc: "Celebra con tu equipo en OcoaBay, hasta 200 personas, a 1.5 h de Santo Domingo: tour entre las viñas, cata, cocina del horno de leña, piscina infinita y brindis con KiBay. Pide tu cotización.",
    eyebrow: "Eventos corporativos · OcoaBay",
    h1: "Lleva a tu equipo al viñedo",
    lede: "Fiestas de fin de año, team building, reuniones y lanzamientos para grupos de hasta 200 personas, en el único resort vitivinícola del Caribe, frente a la Bahía de Ocoa y a solo 1.5 h de Santo Domingo.",
    ctaQuote: "Cotiza tu evento", ctaShop: "Ver experiencias", ctaShopHref: "/experiencias/",
    whyTitle: "Por qué celebrar en OcoaBay",
    why: [
      ["Un día fuera de la oficina", "Viñedo, bodega, Club House y piscina infinita frente a la bahía: las mejores ideas no salen de una sala de reuniones."],
      ["Vino y cocina dominicana", "Cata de nuestros vinos tropicales con quesos, mermeladas artesanales y focaccia, y comida del horno de leña."],
      ["Hasta 200 personas", "Desde un equipo pequeño hasta toda la empresa. Nos encargamos de los espacios, la comida y las actividades para que tú solo disfrutes con tu equipo."],
    ],
    proof: "Empresas de consumo masivo, farmacéuticas y concesionarios ya celebraron sus eventos con nosotros este año.",
    waysTitle: "Qué puedes celebrar",
    ways: [
      ["Fiesta de fin de año", "Tour entre las viñas, cata, comida en el Club House, piscina infinita y un brindis con KiBay Espumante para cerrar el año.", "#cotizar", "Cotizar la fiesta"],
      ["Team building", "Un día de viñedo y actividades al aire libre para conectar al equipo fuera de la rutina.", "#cotizar", "Cotizar el día"],
      ["Reuniones y retiros", "Juntas directivas, planificación anual o conferencias en un entorno tranquilo que inspira.", "#cotizar", "Cotizar la reunión"],
      ["Lanzamientos e incentivos", "Presenta tu producto o premia a tu equipo con una experiencia que no van a olvidar.", "#cotizar", "Cotizar el evento"],
    ],
    stepsTitle: "Cómo funciona",
    steps: [
      ["Cuéntanos", "Tipo de evento, cuántas personas y qué fecha prefieres."],
      ["Recibe tu propuesta", "Te enviamos el plan y el precio por correo desde info@ocoabay.com."],
      ["Ajustamos los detalles", "Menú, actividades y horarios a la medida de tu grupo."],
      ["Disfruta", "Tu equipo llega y nosotros nos encargamos del resto."],
    ],
    deadline: "Diciembre se llena rápido: si buscas fecha para tu fiesta de fin de año, escríbenos con tiempo.",
    formTitle: "Cotiza tu evento",
    formLede: "Te respondemos por correo con una propuesta. También puedes escribirnos a",
    f: { company: "Empresa", name: "Tu nombre", email: "Correo", phone: "Teléfono / WhatsApp", qty: "¿Cuántas personas?", interest: "Tipo de evento", city: "¿Desde dónde viene el grupo?", date: "Fecha preferida", message: "Cuéntanos más sobre tu evento", send: "Enviar solicitud", sending: "Enviando…", ok: "¡Recibido! Te escribimos pronto desde info@ocoabay.com.", err: "No se pudo enviar. Revisa el correo y vuelve a intentar, o escríbenos a info@ocoabay.com." },
    interests: [["year-end", "Fiesta de fin de año"], ["team-building", "Team building"], ["meeting", "Reunión o retiro"], ["launch", "Lanzamiento o incentivo"], ["gifts", "También regalos de Navidad para el equipo"]],
    qtyOpts: ["10–24", "25–49", "50–99", "100–200"],
    legal: "Bebidas alcohólicas solo para mayores de 18 años. Disfruta con responsabilidad.",
    other: "Read in English",
  },
  en: {
    title: "Corporate events at the vineyard | Year-end parties and team building | OcoaBay",
    desc: "Celebrate with your team at OcoaBay, up to 200 guests, 90 minutes from Santo Domingo: vineyard tour, tasting, wood-fired cooking, infinity pool and a KiBay toast. Request a quote.",
    eyebrow: "Corporate events · OcoaBay",
    h1: "Bring your team to the vineyard",
    lede: "Year-end parties, team building, meetings and launches for groups of up to 200 guests, at the Caribbean's only wine resort, on the Bay of Ocoa and just 90 minutes from Santo Domingo.",
    ctaQuote: "Get an event quote", ctaShop: "See experiences", ctaShopHref: "/experiences/",
    whyTitle: "Why celebrate at OcoaBay",
    why: [
      ["A day away from the office", "Vineyard, winery, Club House and an infinity pool over the bay: breakthrough ideas rarely happen in a meeting room."],
      ["Wine and Dominican cooking", "A tasting of our tropical wines with cheeses, artisanal jams and focaccia, plus food from the wood-fired oven."],
      ["Up to 200 guests", "From a small team to the whole company. We take care of the spaces, food and activities so you can simply enjoy the day with your team."],
    ],
    proof: "Consumer goods companies, pharma firms and car dealers have already held their events with us this year.",
    waysTitle: "What you can celebrate",
    ways: [
      ["Year-end party", "Vineyard tour, tasting, lunch at the Club House, infinity pool and a KiBay sparkling toast to close the year.", "#cotizar", "Quote the party"],
      ["Team building", "A day in the vineyard with outdoor activities to connect your team outside the routine.", "#cotizar", "Quote the day"],
      ["Meetings and retreats", "Board meetings, annual planning or conferences in a calm, inspiring setting.", "#cotizar", "Quote the meeting"],
      ["Launches and incentives", "Present your product or reward your team with an experience they won't forget.", "#cotizar", "Quote the event"],
    ],
    stepsTitle: "How it works",
    steps: [
      ["Tell us", "Type of event, number of guests and your preferred date."],
      ["Get your proposal", "We email the plan and pricing from info@ocoabay.com."],
      ["Fine-tune", "Menu, activities and timing tailored to your group."],
      ["Enjoy", "Your team arrives and we take care of the rest."],
    ],
    deadline: "December fills up fast: if you're looking for a year-end party date, get in touch early.",
    formTitle: "Get an event quote",
    formLede: "We'll reply by email with a proposal. You can also write to",
    f: { company: "Company", name: "Your name", email: "Email", phone: "Phone / WhatsApp", qty: "How many guests?", interest: "Type of event", city: "Where is the group coming from?", date: "Preferred date", message: "Tell us more about your event", send: "Send request", sending: "Sending…", ok: "Received! We'll write to you soon from info@ocoabay.com.", err: "Couldn't send. Check your email address and try again, or write to info@ocoabay.com." },
    interests: [["year-end", "Year-end party"], ["team-building", "Team building"], ["meeting", "Meeting or retreat"], ["launch", "Launch or incentive"], ["gifts", "Christmas gifts for the team too"]],
    qtyOpts: ["10–24", "25–49", "50–99", "100–200"],
    legal: "Alcoholic drinks only for adults 18+. Please enjoy responsibly.",
    other: "Leer en español",
  },
};

function page(kind, lang) {
  const t = (kind === "events" ? EV : T)[lang], f = t.f, other = PATHS[kind][lang === "es" ? "en" : "es"];
  const field = (name, label, type = "text", extra = "") =>
    `<label class="cg-field"><span>${esc(label)}</span><input name="${name}" type="${type}" ${extra}></label>`;
  return `<div class="ob-blog cg">
  <section class="cg-hero${t.hero ? "" : " cg-hero-text-only"}">
    <div class="cg-hero-text">
      <span class="ob-eyebrow">${esc(t.eyebrow)}</span>
      <h1>${esc(t.h1)}</h1>
      <p class="ob-lede">${esc(t.lede)}</p>
      <div class="cg-actions"><a class="ob-btn" href="#cotizar">${esc(t.ctaQuote)} →</a><a class="cg-link" href="${t.ctaShopHref || "/store/"}">${esc(t.ctaShop)}</a></div>
      <p class="ob-lang"><a href="${other}" hreflang="${lang === "es" ? "en" : "es"}">${esc(t.other)}</a></p>
    </div>
    ${t.hero ? `<figure class="cg-hero-img"><img src="${img(t.hero, 1000)}" alt="${lang === "es" ? "Bolsa de regalo OcoaBay con French Colombard, KiBay y Rosé" : "OcoaBay gift bag with French Colombard, KiBay and Rosé"}" width="724" height="1086" fetchpriority="high"></figure>` : ""}
  </section>

  <section class="cg-section">
    <h2>${esc(t.whyTitle)}</h2>
    <div class="cg-why">${t.why.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>
    <p class="cg-proof">${esc(t.proof)}</p>
  </section>

  ${t.wines ? `<section class="cg-section">
    <h2>${esc(t.winesTitle)}</h2>
    <div class="cg-wines">${t.wines.map((w) => `<article class="cg-wine">
      <img src="${w.img}" alt="${esc(w.name)}" loading="lazy" width="600" height="600">
      <h3>${esc(w.name)}</h3><p>${esc(w.note)}</p>
      ${w.quoteOnly ? `<a href="#cotizar">${esc(t.quoteOnly)} →</a>` : `<a href="/product/${w.slug}/">${esc(t.shopLink)} →</a>`}
    </article>`).join("")}</div>
  </section>` : ""}

  <section class="cg-section">
    <h2>${esc(t.waysTitle)}</h2>
    <div class="cg-ways">${t.ways.map(([h, p, href, label]) => `<div class="cg-way"><h3>${esc(h)}</h3><p>${esc(p)}</p><a href="${href}">${esc(label)} →</a></div>`).join("")}</div>
  </section>

  <section class="cg-section${t.stepsImg ? " cg-split" : ""}">
    ${t.stepsImg ? `<figure><img src="${img(t.stepsImg, 900)}" alt="" loading="lazy" width="900" height="1125"></figure>` : ""}
    <div>
      <h2>${esc(t.stepsTitle)}</h2>
      <ol class="cg-steps">${t.steps.map(([h, p]) => `<li><strong>${esc(h)}</strong><span>${esc(p)}</span></li>`).join("")}</ol>
      <p class="cg-note">${esc(t.deadline)}</p>
    </div>
  </section>

  <section class="cg-section cg-form-wrap" id="cotizar">
    <h2>${esc(t.formTitle)}</h2>
    <p class="cg-form-lede">${esc(t.formLede)} <a href="mailto:info@ocoabay.com">info@ocoabay.com</a> ${lang === "es" ? "o llamarnos al" : "or call"} <a href="tel:+18498766563">+1 (849) 876-6563</a>${lang === "es" ? ". WhatsApp (solo mensajes):" : ". WhatsApp (messages only):"} <a href="https://wa.me/18098661007" target="_blank" rel="noopener">+1 (809) 866-1007</a>.</p>
    <form class="cg-form" id="cg-form" novalidate>
      <input type="hidden" name="lang" value="${lang}">
      <input type="hidden" name="kind" value="${kind}">
      <input type="hidden" name="utm" value="">
      <label class="cg-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <div class="cg-row">${field("company", f.company, "text", 'required autocomplete="organization"')}${field("name", f.name, "text", 'required autocomplete="name"')}</div>
      <div class="cg-row">${field("email", f.email, "email", 'required autocomplete="email"')}${field("phone", f.phone, "tel", 'autocomplete="tel"')}</div>
      <div class="cg-row">
        <label class="cg-field"><span>${esc(f.qty)}</span><select name="quantity" required><option value=""></option>${t.qtyOpts.map((o) => `<option>${o}</option>`).join("")}</select></label>
        ${field("city", f.city, "text")}
      </div>
      <fieldset class="cg-field cg-checks"><legend>${esc(f.interest)}</legend>${t.interests.map(([v, l]) => `<label><input type="checkbox" name="interest" value="${v}"> ${esc(l)}</label>`).join("")}</fieldset>
      <div class="cg-row">${field("needed_by", f.date, "date")}${f.logo ? `<label class="cg-check-one"><input type="checkbox" name="logo" value="yes"> ${esc(f.logo)}</label>` : ""}</div>
      <label class="cg-field"><span>${esc(f.message)}</span><textarea name="message" rows="4" maxlength="2000"></textarea></label>
      <button class="ob-btn" type="submit">${esc(f.send)}</button>
      <p class="cg-status" role="status" aria-live="polite"></p>
    </form>
    <p class="cg-legal">${esc(t.legal)}</p>
  </section>
</div>
<script>
(function () {
  var form = document.getElementById("cg-form"); if (!form) return;
  var q = new URLSearchParams(location.search), utm = [];
  q.forEach(function (v, k) { if (/^utm_/.test(k)) utm.push(k + "=" + v); });
  form.utm.value = utm.join("&");
  var status = form.querySelector(".cg-status"), btn = form.querySelector("button");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var d = {}; new FormData(form).forEach(function (v, k) { d[k] = d[k] ? [].concat(d[k], v) : v; });
    btn.disabled = true; btn.textContent = ${JSON.stringify(f.sending)}; status.textContent = "";
    fetch("/api/corporate-quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw 0; }); })
      .then(function () { form.reset(); status.textContent = ${JSON.stringify(f.ok)}; status.className = "cg-status ok"; })
      .catch(function () { status.textContent = ${JSON.stringify(f.err)}; status.className = "cg-status err"; })
      .then(function () { btn.disabled = false; btn.textContent = ${JSON.stringify(f.send)}; });
  });
})();
</script>`;
}

async function landing(context, kind, lang) {
  const parts = [].concat(context.params.path || []).filter(Boolean);
  if (parts.length) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const t = (kind === "events" ? EV : T)[lang], canonical = SITE + PATHS[kind][lang];
  return renderShell(context, lang, {
    title: t.title, description: t.desc, canonical, image: img(t.hero || HERO, 1200), ogType: "website",
    alternates: PATHS[kind], css: "/assets/corporate-gifts.css?v=2",
    schema: { "@context": "https://schema.org", "@type": "WebPage", name: t.title, description: t.desc, url: canonical, inLanguage: lang === "es" ? "es-DO" : "en-US",
      publisher: { "@type": "Organization", name: "OcoaBay", url: SITE } },
    content: page(kind, lang),
  });
}

export const corporateGifts = (context, lang) => landing(context, "gifts", lang);
export const corporateEvents = (context, lang) => landing(context, "events", lang);
