// OcoaBay Instagram/Facebook carousel — same style as the 25–26 Oct 2026 posts (see
// BLOG-SOCIAL-AUTOMATION.md §9): slide 1 = real photo, slides 2–4 = burgundy/gold text cards.
// Copy is day-aware: Monday–Friday count down to the weekend, Saturday/Sunday say "today, there is
// still time". Every carousel includes KiBay Espumante (rule §7b). Used by /admin/social-cards.html
// (preview + JPEG export, 1080×1350 CSS px rendered at 2× = 2160×2700).
(function (root) {
  var DAYS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
  var STRIP = ["L", "M", "M", "J", "V", "S", "D"];
  var WEEKDAY_BODY = {
    1: "Empieza la semana sabiendo dónde vas a estar el sábado.",
    2: "Todavía queda semana, pero tu plan ya puede estar listo.",
    3: "Mitad de semana: el mejor momento para reservar tu sábado o domingo.",
    4: "El fin de semana ya se siente. Asegura tu lugar en el viñedo.",
    5: "Mañana abrimos. ¿Ya tienes tu plan?",
  };

  // dow: 0 = Sunday … 6 = Saturday (Dominican Republic date of the post).
  function slidesFor(dow, over) {
    over = over || {};
    var holiday = !!over.holiday;   // public holiday on a weekday: same "today" cards as the weekend
    var weekend = dow === 0 || dow === 6 || holiday;
    var dayName = holiday ? "día feriado" : DAYS[dow].toLowerCase();
    var eyebrowToday = holiday ? "HOY ES FERIADO" : "HOY, " + DAYS[dow];
    var s2, s3, s4;
    if (weekend) {
      s2 = { type: "hook", eyebrow: eyebrowToday, title: "¿Todavía sin planes?", accent: "Estás a tiempo.",
        body: "Vino, buena mesa, una KiBay bien fría y vista a la Bahía de Ocoa, a solo 1.5 h de Santo Domingo.", next: "Mira tu " + dayName };
      s3 = { type: "list", title: "Tu " + dayName + " en el viñedo", next: "Reserva tu lugar",
        items: [["Tour entre las viñas"], ["Cata de nuestros vinos"], ["KiBay Espumante bien frío", "Nuevo: mango y chinola, en lata"], ["Piscina infinita frente a la bahía"]] };
      s4 = { type: "cta", eyebrow: eyebrowToday, title: "Reserva hoy y ven a visitarnos",
        body: holiday ? "Abrimos los días feriados. Todavía hay tiempo para venir hoy." : dow === 6 ? "Todavía hay tiempo para tu sábado, o tu domingo, en el viñedo." : "Todavía hay tiempo para tu domingo en el viñedo." };
    } else {
      var left = 6 - dow;
      s2 = { type: "countdown", eyebrow: "CUENTA REGRESIVA", today: dow,
        title: left === 1 ? "Mañana empieza tu fin de semana en el viñedo" : left + " días para tu fin de semana en el viñedo",
        body: WEEKDAY_BODY[dow], next: "Mira lo que te espera" };
      s3 = { type: "list", title: "Lo que te espera este finde", next: "Asegura tu lugar",
        items: [["La experiencia del vino", "Tour entre las viñas y cata guiada"], ["KiBay Espumante", "Nuevo: mango y chinola, en lata y bien frío"],
          ["El club", "Restaurante, bar y piscina frente a la bahía"], ["El atardecer", "Copa en mano, el sol detrás de las montañas"]] };
      s4 = { type: "cta", eyebrow: "ESTE FIN DE SEMANA", title: "Reserva ya tu sábado o domingo", body: "Planéalo hoy y llega el fin de semana con todo listo." };
    }
    [s2, s3, s4].forEach(function (s, i) { Object.assign(s, over["s" + (i + 2)] || {}); });
    return [{ type: "photo", photo: over.photo || "" }, s2, s3, s4];
  }

  // Instagram caption (Spanish first, short English paragraph) — matches the voice of the Oct posts.
  // opts: { holiday: "Navidad" | "", articleUrl } — articleUrl is mentioned on blog days (Thursday).
  function captionFor(dow, opts) {
    opts = opts || {};
    var weekend = dow === 0 || dow === 6 || !!opts.holiday;
    var day = opts.holiday ? "día feriado" : DAYS[dow].toLowerCase();
    var es = weekend
      ? "¿Todavía sin planes para hoy? 🍇\nEstás a tiempo de vivir un " + day + " diferente en OcoaBay: tour entre las viñas, cata de nuestros vinos y piscina infinita frente a la Bahía de Ocoa. Y para refrescarte, KiBay Espumante, nuestro nuevo espumante de mango y chinola en lata, bien frío. Todo a solo 1.5 h de Santo Domingo."
      : (6 - dow === 1 ? "Mañana empieza el fin de semana… ¿ya sabes dónde lo vas a pasar?" : "Faltan " + (6 - dow) + " días para el fin de semana… ¿ya sabes dónde lo vas a pasar?") +
        "\nEste sábado o domingo vive la experiencia OcoaBay: tour entre las viñas, cata de nuestros vinos, un día en el club con restaurante, bar y piscina frente a la Bahía de Ocoa, y KiBay Espumante, nuestro nuevo espumante de mango y chinola en lata. Y para cerrar, un atardecer copa en mano.";
    if (opts.holiday) es = "Hoy es " + opts.holiday + " y abrimos 🍇\n¿Todavía sin planes? Ven a OcoaBay: tour entre las viñas, cata de nuestros vinos, piscina infinita frente a la Bahía de Ocoa y KiBay Espumante, nuestro nuevo espumante de mango y chinola en lata, bien frío. A solo 1.5 h de Santo Domingo.";
    if (opts.articleUrl) es += "\n\n📖 Nuevo en el blog: cómo vivir tu fin de semana en OcoaBay (link en la bio).";
    var en = weekend
      ? "Still no plans today? Spend your " + (opts.holiday ? "holiday" : ["Sunday", "", "", "", "", "", "Saturday"][dow]) + " at our vineyard on the Bay of Ocoa: wine tour, tasting, infinity pool and our new KiBay Sparkling (mango & passion fruit, in a can). 90 min from Santo Domingo."
      : "Weekend plans? Wine tour, tasting, the Club House pool on the Bay of Ocoa and our new KiBay Sparkling in a can. Book your Saturday or Sunday.";
    return es + "\n\nReserva " + (weekend ? "hoy" : "tu fin de semana") + ":\nocoabay.com/reservacion\n(también en el link de la bio)\n\n🇺🇸 " + en +
      "\n\nDisfruta con responsabilidad. +18\n\n#OcoaBay #KiBay #VinoDominicano #Enoturismo #PlanesRD #" + (weekend ? (dow === 6 ? "SabadoEnFamilia" : "DomingoEnFamilia") : "FinDeSemana") + " #BahiaDeOcoa #Espumante";
  }

  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function dots(i) {
    return '<div class="sc-dots">' + [1, 2, 3, 4].map(function (n) { return '<span class="' + (n === i ? "on" : "") + '"></span>'; }).join("") + "</div>";
  }

  function cardHtml(s, i) {
    if (s.type === "photo") return '<div class="sc-card sc-photo" style="background-image:url(\'' + esc(s.photo) + '\')"></div>';
    var h = '<div class="sc-card sc-t-' + s.type + '"><div class="sc-brand">OCOABAY</div><div class="sc-main">';
    if (s.eyebrow) h += '<div class="sc-eyebrow">' + esc(s.eyebrow) + "</div>";
    h += '<h2 class="sc-title">' + esc(s.title) + "</h2>";
    if (s.type === "countdown") {
      h += '<div class="sc-strip">' + STRIP.map(function (d, k) {
        var dow = (k + 1) % 7, cls = dow === 6 || dow === 0 ? "wk" : dow === s.today ? "today" : "";
        return '<span class="' + cls + '"><b>' + d + "</b>" + (cls === "wk" ? "<i>VIÑEDO</i>" : cls === "today" ? "<i>HOY</i>" : "") + "</span>";
      }).join("") + "</div>";
    }
    if (s.accent) h += '<div class="sc-accent">' + esc(s.accent) + "</div>";
    if (s.items) h += '<ol class="sc-list">' + s.items.map(function (it, k) {
      return "<li><em>0" + (k + 1) + "</em><div><strong>" + esc(it[0]) + "</strong>" + (it[1] ? "<small>" + esc(it[1]) + "</small>" : "") + "</div></li>";
    }).join("") + "</ol>";
    if (s.body) h += '<p class="sc-body">' + esc(s.body) + "</p>";
    // s.box = [label, url] overrides the reservation link (e.g. corporate-gift campaign cards).
    if (s.type === "cta") { var box = s.box || ["Reserva aquí", "ocoabay.com/reservacion"]; h += '<div class="sc-box"><div><strong>' + esc(box[0]) + "</strong><span>" + esc(box[1]) + '</span></div><b>→</b></div><div class="sc-bio">Link en la bio</div>'; }
    h += "</div>" + '<div class="sc-foot">' + dots(i) + (s.type === "cta" ? '<span class="sc-tag">La comunidad de la vid</span>' : '<span class="sc-next">' + esc(s.next || "") + " <b>→</b></span>") + "</div></div>";
    return h;
  }

  root.OcoaCards = { slidesFor: slidesFor, captionFor: captionFor, cardHtml: cardHtml };
})(typeof window !== "undefined" ? window : globalThis);
