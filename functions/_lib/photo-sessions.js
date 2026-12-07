// Photo sessions landing — ES /sesiones-de-fotos/ · EN /en/photo-sessions/ — rendered in the site shell like the
// corporate pages (same .cg layout + corporate-gifts.css). Babula Shots RD is OcoaBay's official photographer;
// the quote form posts to /api/photo-quote (stored in submissions, emailed to cs@/info@ + Babula Shots).
// Prices live in PRICE so the page, the emails and the bot (KB) stay in step when they change.
import { renderShell } from "./blog.js";

const SITE = "https://ocoabay.com";
export const PHOTO_PATHS = { es: "/sesiones-de-fotos/", en: "/en/photo-sessions/" };
export const PRICE = { session: 350, location: 200 }; // USD: session from (Babula Shots RD) + OcoaBay location access per session
export const PHOTOGRAPHER = { name: "Babula Shots RD", url: "https://babulashotsrd.com", email: "info@babulashotsrd.com" };
// The matching pages on babulashotsrd.com (built there; they link back here). Until they are live,
// PARTNER_LIVE=false keeps visible links on the photographer's home page so nobody hits a 404.
export const PARTNER_PAGES = { es: "https://babulashotsrd.com/fotografo-oficial-ocoabay/", en: "https://babulashotsrd.com/en/ocoabay-official-photographer/" };
const PARTNER_LIVE = true;
const partnerHref = (lang) => (PARTNER_LIVE ? PARTNER_PAGES[lang] : PHOTOGRAPHER.url + "/");
const ph = (id) => `/social/photos/${id}.jpg`;
const P = {
  hero: "1lJkjz7fnKECubuYIyF5Vfqp5IVv6yXhr",   // couple walking the bougainvillea path
  vines: "1RWn08V1Ok6rDqztetaorJq8YcEkhfZ2t",  // couple sitting among the vines
  pool: "1j1Jgf6t1UAMgZAzzFGOFEoXG2aAVLzxE",   // infinity pool over the bay
  path: "184HFmeMLTbMXTnntuiAzG6kdAvBXc5OY",   // portrait on the flower path
  terrace: "1P7nT8D4XJeoN5h9FjxW6dGzpcWD0I1zW",// portrait on the terrace
  aerial: "1BXEX5AFXcP6lspLPUzVQcohBN9EurqAA", // Club House and pool from above
};
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const SESSION_TYPES = {
  es: [["proposal", "Propuesta de matrimonio"], ["preboda", "Pre boda"], ["romantic", "Sesión romántica / de pareja"], ["wedding", "Boda"], ["personal", "Sesión personal (retrato, cumpleaños, maternidad, quinceañera, familia)"], ["business", "Negocios (retratos corporativos, marca personal, producto)"]],
  en: [["proposal", "Marriage proposal"], ["preboda", "Engagement / pre-wedding"], ["romantic", "Romantic / couples session"], ["wedding", "Wedding"], ["personal", "Personal (portrait, birthday, maternity, quinceañera, family)"], ["business", "Business (headshots, personal brand, product)"]],
};

const T = {
  es: {
    title: "Sesiones de fotos en el viñedo | Propuestas, pre boda, parejas, bodas y negocios | OcoaBay",
    desc: `Sesiones de fotos en OcoaBay, Bahía de Ocoa: propuestas de matrimonio, pre boda, parejas, bodas, retratos y fotos de negocio entre viñedos, flores y piscina infinita. Con Babula Shots RD, fotógrafo oficial. Desde US$${PRICE.session}.`,
    eyebrow: "Sesiones de fotos · OcoaBay",
    h1: "Tu sesión de fotos entre viñedos y mar",
    lede: "Viñedos, caminos de flores, la bodega y una piscina infinita frente a la Bahía de Ocoa, a 1.5 h de Santo Domingo. Con nuestro fotógrafo oficial, Babula Shots RD.",
    ctaQuote: "Pide tu cotización", ctaOther: "Conoce a Babula Shots RD",
    heroAlt: "Pareja caminando por el sendero de buganvillas de OcoaBay",
    whyTitle: "Por qué hacer tu sesión en OcoaBay",
    why: [
      ["Una locación que no se repite", "Hileras de viñedo, buganvillas, terrazas de madera y el azul de la bahía en un solo lugar. Fotos que no parecen de ningún otro sitio."],
      ["Fotógrafo oficial", "Babula Shots RD conoce cada rincón de la finca y a qué hora cae la mejor luz en cada uno."],
      ["Haz del día una salida", "Antes o después de la sesión, almuerza en el Club House (sin consumo mínimo) o reserva una cata de vinos."],
    ],
    typesTitle: "Tipos de sesión",
    types: [
      ["Propuesta de matrimonio", "Le pides matrimonio entre las viñas o frente a la bahía y nosotros capturamos el momento, sin que se dé cuenta. Te ayudamos a planear el lugar y la hora."],
      ["Pre boda", "La sesión de compromiso o save the date, entre las viñas y con la bahía de fondo."],
      ["Sesiones románticas", "Aniversarios, lunas de miel o simplemente ustedes dos, con una copa de vino al atardecer."],
      ["Bodas", "Cobertura de tu boda en OcoaBay, de los preparativos al brindis.", "/evento/", "Ver eventos en OcoaBay"],
      ["Sesiones personales", "Retratos, cumpleaños, maternidad, quinceañeras y familia."],
      ["Negocios", "Retratos corporativos, marca personal, fotos de producto y contenido para redes."],
    ],
    priceTitle: "Precios",
    price: [
      [`Desde US$${PRICE.session}`, "Sesión fotográfica con Babula Shots RD. El precio final depende del tipo de sesión, la duración y el número de fotos."],
      [`US$${PRICE.location}`, "Acceso a las locaciones de OcoaBay por sesión: viñedo, caminos de flores, terrazas y piscina."],
    ],
    priceNote: "Las bodas y los eventos completos se cotizan aparte. Todas las sesiones son con reserva previa.",
    galleryTitle: "La locación",
    gallery: [[P.vines, "Pareja sentada entre las viñas"], [P.pool, "Piscina infinita frente a la bahía"], [P.path, "Retrato en el sendero de flores"], [P.aerial, "El Club House y la piscina desde el aire"]],
    stepsTitle: "Cómo funciona",
    steps: [
      ["Cuéntanos", "Qué tipo de sesión quieres, cuántas personas y qué fecha prefieres."],
      ["Recibe tu cotización", "Babula Shots RD te envía la propuesta y el precio por correo."],
      ["Reserva la fecha", "Coordinamos el día y la hora con OcoaBay, normalmente con la luz de la tarde."],
      ["Disfruta la sesión", "Llega, relájate y déjate guiar. Recibe tus fotos editadas después de la sesión."],
    ],
    note: "La mejor luz es en la tarde, de 16:00 a 18:30. Las fechas se coordinan con las visitas y eventos de OcoaBay, así que escríbenos con tiempo.",
    formTitle: "Pide tu cotización",
    formLede: "Te respondemos por correo con la propuesta. También puedes escribirnos a",
    f: { name: "Tu nombre", email: "Correo", phone: "Teléfono / WhatsApp", type: "Tipo de sesión", people: "¿Cuántas personas?", date: "Fecha preferida", message: "Cuéntanos tu idea", send: "Enviar solicitud", sending: "Enviando…", ok: "¡Recibido! Te escribimos pronto con tu cotización.", err: "No se pudo enviar. Revisa el correo y vuelve a intentar, o escríbenos a info@ocoabay.com." },
    peopleOpts: ["1", "2", "3–5", "6–10", "10+"],
    official: "Fotógrafo oficial de OcoaBay:",
    other: "Read in English",
  },
  en: {
    title: "Photo sessions at the vineyard | Proposals, engagement, couples, weddings and business | OcoaBay",
    desc: `Photo sessions at OcoaBay on the Bay of Ocoa: marriage proposals, engagement, couples, weddings, portraits and business shoots among vines, flowers and an infinity pool. With Babula Shots RD, official photographer. From US$${PRICE.session}.`,
    eyebrow: "Photo sessions · OcoaBay",
    h1: "Your photo session between the vines and the sea",
    lede: "Vineyards, flower-lined paths, the winery and an infinity pool overlooking the Bay of Ocoa, 90 minutes from Santo Domingo. With our official photographer, Babula Shots RD.",
    ctaQuote: "Request a quote", ctaOther: "Meet Babula Shots RD",
    heroAlt: "Couple walking down OcoaBay's bougainvillea path",
    whyTitle: "Why shoot at OcoaBay",
    why: [
      ["A location like no other", "Rows of vines, bougainvillea, wooden terraces and the blue of the bay in one place. Photos that don't look like anywhere else."],
      ["Official photographer", "Babula Shots RD knows every corner of the estate and when the best light falls on each one."],
      ["Make a day of it", "Before or after your session, have lunch at the Club House (no minimum spend) or book a wine tasting."],
    ],
    typesTitle: "Session types",
    types: [
      ["Marriage proposal", "You pop the question among the vines or overlooking the bay and we capture the moment without them noticing. We help you plan the spot and the time."],
      ["Engagement", "Your engagement or save-the-date shoot among the vines, with the bay behind you."],
      ["Romantic sessions", "Anniversaries, honeymoons or just the two of you, with a glass of wine at sunset."],
      ["Weddings", "Coverage of your OcoaBay wedding, from getting ready to the toast.", "/events/", "See events at OcoaBay"],
      ["Personal sessions", "Portraits, birthdays, maternity, quinceañeras and family."],
      ["Business", "Corporate headshots, personal branding, product photos and social content."],
    ],
    priceTitle: "Pricing",
    price: [
      [`From US$${PRICE.session}`, "Photo session with Babula Shots RD. The final price depends on the session type, length and number of photos."],
      [`US$${PRICE.location}`, "Access to OcoaBay's locations per session: vineyard, flower paths, terraces and pool."],
    ],
    priceNote: "Weddings and full events are quoted separately. All sessions require a reservation.",
    galleryTitle: "The location",
    gallery: [[P.vines, "Couple sitting among the vines"], [P.pool, "Infinity pool overlooking the bay"], [P.path, "Portrait on the flower path"], [P.aerial, "The Club House and pool from above"]],
    stepsTitle: "How it works",
    steps: [
      ["Tell us", "What kind of session you want, how many people and your preferred date."],
      ["Get your quote", "Babula Shots RD emails you a proposal and price."],
      ["Book the date", "We set the day and time with OcoaBay, usually in the afternoon light."],
      ["Enjoy the session", "Arrive, relax and let us guide you. You receive your edited photos after the session."],
    ],
    note: "The best light is in the afternoon, 4:00–6:30 pm. Dates are coordinated with OcoaBay's visits and events, so get in touch early.",
    formTitle: "Request a quote",
    formLede: "We'll reply by email with a proposal. You can also write to",
    f: { name: "Your name", email: "Email", phone: "Phone / WhatsApp", type: "Session type", people: "How many people?", date: "Preferred date", message: "Tell us your idea", send: "Send request", sending: "Sending…", ok: "Received! We'll write to you soon with your quote.", err: "Couldn't send. Check your email address and try again, or write to info@ocoabay.com." },
    peopleOpts: ["1", "2", "3–5", "6–10", "10+"],
    official: "OcoaBay's official photographer:",
    other: "Leer en español",
  },
};

function page(lang) {
  const t = T[lang], f = t.f, other = PHOTO_PATHS[lang === "es" ? "en" : "es"];
  const field = (name, label, type = "text", extra = "") =>
    `<label class="cg-field"><span>${esc(label)}</span><input name="${name}" type="${type}" ${extra}></label>`;
  return `<div class="ob-blog cg ps">
  <section class="cg-hero">
    <div class="cg-hero-text">
      <span class="ob-eyebrow">${esc(t.eyebrow)}</span>
      <h1>${esc(t.h1)}</h1>
      <p class="ob-lede">${esc(t.lede)}</p>
      <div class="cg-actions"><a class="ob-btn" href="#cotizar">${esc(t.ctaQuote)} →</a><a class="cg-link" href="${partnerHref(lang)}" target="_blank" rel="noopener">${esc(t.ctaOther)}</a></div>
      <p class="ob-lang"><a href="${other}" hreflang="${lang === "es" ? "en" : "es"}">${esc(t.other)}</a></p>
    </div>
    <figure class="cg-hero-img"><img src="${ph(P.hero)}" alt="${esc(t.heroAlt)}" width="1080" height="1350" fetchpriority="high"></figure>
  </section>

  <section class="cg-section">
    <h2>${esc(t.whyTitle)}</h2>
    <div class="cg-why">${t.why.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>
  </section>

  <section class="cg-section">
    <h2>${esc(t.typesTitle)}</h2>
    <div class="cg-ways">${t.types.map(([h, p, href, label]) => `<div class="cg-way"><h3>${esc(h)}</h3><p>${esc(p)}</p><a href="${href || "#cotizar"}">${esc(label || t.ctaQuote)} →</a></div>`).join("")}</div>
  </section>

  <section class="cg-section">
    <h2>${esc(t.priceTitle)}</h2>
    <div class="ps-prices">${t.price.map(([amt, p]) => `<div class="ps-price"><strong>${esc(amt)}</strong><p>${esc(p)}</p></div>`).join("")}</div>
    <p class="cg-note">${esc(t.priceNote)}</p>
  </section>

  <section class="cg-section">
    <h2>${esc(t.galleryTitle)}</h2>
    <div class="ps-gallery">${t.gallery.map(([id, alt]) => `<figure><img src="${ph(id)}" alt="${esc(alt)}" loading="lazy" width="1080" height="1350"></figure>`).join("")}</div>
  </section>

  <section class="cg-section cg-split">
    <figure><img src="${ph(P.terrace)}" alt="" loading="lazy" width="1080" height="1350"></figure>
    <div>
      <h2>${esc(t.stepsTitle)}</h2>
      <ol class="cg-steps">${t.steps.map(([h, p]) => `<li><strong>${esc(h)}</strong><span>${esc(p)}</span></li>`).join("")}</ol>
      <p class="cg-note">${esc(t.note)}</p>
    </div>
  </section>

  <section class="cg-section cg-form-wrap" id="cotizar">
    <h2>${esc(t.formTitle)}</h2>
    <p class="cg-form-lede">${esc(t.formLede)} <a href="mailto:info@ocoabay.com">info@ocoabay.com</a> ${lang === "es" ? "o llamarnos al" : "or call"} <a href="tel:+18498766563">+1 (849) 876-6563</a>${lang === "es" ? ". WhatsApp (solo mensajes):" : ". WhatsApp (messages only):"} <a href="https://wa.me/18098661007" target="_blank" rel="noopener">+1 (809) 866-1007</a>.</p>
    <form class="cg-form" id="cg-form" novalidate>
      <input type="hidden" name="lang" value="${lang}">
      <input type="hidden" name="utm" value="">
      <label class="cg-hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
      <div class="cg-row">${field("name", f.name, "text", 'required autocomplete="name"')}${field("email", f.email, "email", 'required autocomplete="email"')}</div>
      <div class="cg-row">${field("phone", f.phone, "tel", 'autocomplete="tel"')}
        <label class="cg-field"><span>${esc(f.type)}</span><select name="session_type" required><option value=""></option>${SESSION_TYPES[lang].map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select></label></div>
      <div class="cg-row">
        <label class="cg-field"><span>${esc(f.people)}</span><select name="people"><option value=""></option>${t.peopleOpts.map((o) => `<option>${o}</option>`).join("")}</select></label>
        ${field("date", f.date, "date")}
      </div>
      <label class="cg-field"><span>${esc(f.message)}</span><textarea name="message" rows="4" maxlength="2000"></textarea></label>
      <button class="ob-btn" type="submit">${esc(f.send)}</button>
      <p class="cg-status" role="status" aria-live="polite"></p>
    </form>
    <p class="cg-legal">${esc(t.official)} <a href="${partnerHref(lang)}" target="_blank" rel="noopener">${PHOTOGRAPHER.name}</a> · babulashotsrd.com</p>
  </section>
</div>
<script>
(function () {
  var form = document.getElementById("cg-form"); if (!form) return;
  var q = new URLSearchParams(location.search), utm = [];
  q.forEach(function (v, k) { if (/^utm_/.test(k)) utm.push(k + "=" + v); });
  form.utm.value = utm.join("&");
  var pre = q.get("type"); if (pre && form.session_type.querySelector('option[value="' + pre.replace(/[^a-z]/g, "") + '"]')) form.session_type.value = pre;
  var status = form.querySelector(".cg-status"), btn = form.querySelector("button");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var d = {}; new FormData(form).forEach(function (v, k) { d[k] = v; });
    btn.disabled = true; btn.textContent = ${JSON.stringify(f.sending)}; status.textContent = "";
    fetch("/api/photo-quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw 0; }); })
      .then(function () { form.reset(); status.textContent = ${JSON.stringify(f.ok)}; status.className = "cg-status ok"; })
      .catch(function () { status.textContent = ${JSON.stringify(f.err)}; status.className = "cg-status err"; })
      .then(function () { btn.disabled = false; btn.textContent = ${JSON.stringify(f.send)}; });
  });
})();
</script>`;
}

// JSON-LD: WebPage + Service (provider = Babula Shots RD, using the same @id as babulashotsrd.com's own
// Organization so search engines merge the two) + the OcoaBay venue + offers + breadcrumb.
function schemaGraph(lang, t, canonical) {
  const es = lang === "es", babula = `${PHOTOGRAPHER.url}#organization`, ocoa = `${SITE}/#organization`;
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", "@id": canonical, url: canonical, name: t.title, description: t.desc, inLanguage: es ? "es-DO" : "en-US",
      isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": `${canonical}#service` }, breadcrumb: { "@id": `${canonical}#breadcrumb` },
      primaryImageOfPage: SITE + ph(P.hero), relatedLink: PARTNER_LIVE ? [PARTNER_PAGES[lang], PHOTOGRAPHER.url + "/"] : [PHOTOGRAPHER.url + "/"] },
    { "@type": "Service", "@id": `${canonical}#service`, name: es ? "Sesiones de fotos en OcoaBay" : "Photo sessions at OcoaBay",
      serviceType: "Photography", description: t.desc, url: canonical, image: SITE + ph(P.hero),
      provider: { "@id": babula }, brand: { "@id": ocoa }, areaServed: { "@type": "Country", name: "Dominican Republic" },
      availableChannel: { "@type": "ServiceChannel", serviceUrl: canonical, serviceLocation: { "@type": "Place", name: "OcoaBay", url: SITE + "/", address: { "@type": "PostalAddress", streetAddress: "Carretera Hatillo Palmar de Ocoa", addressLocality: "Azua", postalCode: "71003", addressCountry: "DO" } } },
      hasOfferCatalog: { "@type": "OfferCatalog", name: t.typesTitle, itemListElement: SESSION_TYPES[lang].map(([, name]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })) },
      offers: [
        { "@type": "Offer", name: es ? "Sesión fotográfica" : "Photo session", priceSpecification: { "@type": "PriceSpecification", minPrice: PRICE.session, priceCurrency: "USD" }, seller: { "@id": babula }, url: canonical },
        { "@type": "Offer", name: es ? "Acceso a las locaciones de OcoaBay" : "OcoaBay location access", price: PRICE.location, priceCurrency: "USD", seller: { "@id": ocoa }, url: canonical },
      ] },
    { "@type": "Organization", "@id": babula, name: PHOTOGRAPHER.name, url: PHOTOGRAPHER.url + "/", email: PHOTOGRAPHER.email, ...(PARTNER_LIVE ? { subjectOf: { "@type": "WebPage", url: PARTNER_PAGES[lang] } } : {}) },
    { "@type": "Organization", "@id": ocoa, name: "OcoaBay", url: SITE + "/" },
    { "@type": "BreadcrumbList", "@id": `${canonical}#breadcrumb`, itemListElement: [
      { "@type": "ListItem", position: 1, name: es ? "Inicio" : "Home", item: SITE + (es ? "/inicio/" : "/") },
      { "@type": "ListItem", position: 2, name: es ? "Sesiones de fotos" : "Photo sessions", item: canonical } ] },
  ] };
}

export async function photoSessions(context, lang) {
  const parts = [].concat(context.params.path || []).filter(Boolean);
  if (parts.length) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const t = T[lang], canonical = SITE + PHOTO_PATHS[lang];
  return renderShell(context, lang, {
    title: t.title, description: t.desc, canonical, image: ph(P.hero), ogType: "website",
    alternates: PHOTO_PATHS, css: "/assets/photo-sessions.css?v=1",
    schema: schemaGraph(lang, t, canonical),
    content: page(lang),
  });
}
