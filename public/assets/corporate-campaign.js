// "Brindis de Equipo" — corporate Christmas gift posts for Instagram @ocoabayrd + Facebook OcoaBay.
// Extra posts at 19:00 DR on top of the daily carousel; same 4-slide style (social-cards.js).
// Instagram captions can't link, so they point to the bio; the Facebook text carries the tracked link.
(function (root) {
  var LINK = "ocoabay.com/regalos-corporativos";
  var BOX = ["Pide tu cotización", LINK];
  var fb = function (n) { return "https://ocoabay.com/regalos-corporativos/?utm_source=facebook&utm_medium=social&utm_campaign=brindis-equipo&utm_content=p" + n; };
  var TAIL = "\n\nDisfruta con responsabilidad. +18\n\n#OcoaBay #KiBay #RegalosCorporativos #RegalosNavideños #VinoDominicano #HechoEnRD #NavidadRD #Espumante";

  var POSTS = [
    { date: "2026-11-17", photo: "1bZdWOs04zx2XMZo2ee_Ni--C477Na0cu", theme: "Lanzamiento",
      s2: { type: "hook", eyebrow: "NAVIDAD 2026 · EMPRESAS", title: "¿Ya elegiste el regalo de tu equipo?", accent: "Que sea hecho en RD.", body: "Vino de nuestro viñedo en la Bahía de Ocoa y KiBay Espumante de mango y chinola.", next: "Mira las opciones" },
      s3: { type: "list", title: "Regalos corporativos OcoaBay", next: "Cotiza aquí", items: [["KiBay Espumante", "Mango y chinola"], ["French Colombard", "Blanco fresco y brillante"], ["Rosé OcoaBay", "Elegante, notas de frutos rojos"], ["Tu logo impreso", "Desde 300 unidades"]] },
      s4: { type: "cta", eyebrow: "REGALOS CORPORATIVOS", title: "Pide tu cotización", body: "Precio por volumen y entrega a tu oficina, cotizados a tu medida." },
      es: "¿Ya elegiste el regalo de Navidad de tu equipo? 🎁🍇\nEste año, que sea hecho en RD: vino de nuestro propio viñedo en la Bahía de Ocoa y KiBay Espumante de mango y chinola. Cajas a tu medida con precio por volumen, entrega a tu oficina y, desde 300 unidades, tu logo impreso.",
      en: "Choosing your team's Christmas gift? Make it Dominican: wine from our vineyard on the Bay of Ocoa and KiBay sparkling. Volume pricing, office delivery, your logo from 300 units." },
    { date: "2026-11-19", photo: "1uMxc64Tl5Q5U639IhuaiSzlmwgzkeF4A", theme: "Las cajas + artículo del blog",
      s2: { type: "hook", eyebrow: "REGALOS PARA TU EQUIPO", title: "Arma tu caja de Navidad", accent: "Tres vinos, a tu gusto.", body: "Combina KiBay, French Colombard y Rosé, con mermeladas y miel artesanal de la finca.", next: "Los tres vinos" },
      s3: { type: "list", title: "Los vinos de la caja", next: "Cotiza tu caja", items: [["KiBay Espumante", "Tropical, mango y chinola"], ["French Colombard", "Manzana verde y cítricos"], ["Rosé", "Limpio, fresco y elegante"], ["Extras de la finca", "Mermeladas y miel artesanal"]] },
      s4: { type: "cta", eyebrow: "CAJAS CORPORATIVAS", title: "Cotiza las cajas de tu equipo", body: "Dinos cuántas y a dónde: te enviamos precio y entrega por correo." },
      es: "Arma la caja de Navidad de tu equipo 🎁\nTres vinos de la Bahía de Ocoa a tu gusto: KiBay Espumante de mango y chinola, French Colombard y Rosé, con mermeladas y miel artesanal de nuestra finca. Te cotizamos precio por volumen y entrega.\n\n📖 Nuevo en el blog: ideas de regalos navideños para empleados (link en la bio).",
      en: "Build your team's Christmas box: KiBay sparkling, French Colombard and Rosé, plus jams and honey from our estate. New on the blog: Christmas gift ideas for employees." },
    { date: "2026-11-24", photo: "1U9SyoipMXTUhVs-nkCMA1frg0NKP3-o7", theme: "Regala un día en el viñedo",
      s2: { type: "hook", eyebrow: "UN REGALO DIFERENTE", title: "Regala un día en el viñedo", accent: "Sin envíos.", body: "Tarjeta de regalo para el Tour de Vinos o la Experiencia Completa. Ideal para equipos grandes.", next: "Qué incluye" },
      s3: { type: "list", title: "Lo que vive tu equipo", next: "Cotiza tus tarjetas", items: [["Carro eléctrico entre las viñas"], ["Cata de nuestros vinos"], ["KiBay Espumante bien frío", "Mango y chinola, en lata"], ["Club House y piscina infinita"]] },
      s4: { type: "cta", eyebrow: "TARJETAS DE REGALO", title: "El regalo que se vive", body: "Cada quien elige su día. Te cotizamos tarjetas para todo tu equipo." },
      es: "¿Y si el regalo de tu equipo fuera un día en el viñedo? 🍇\nTarjetas de regalo OcoaBay para el Tour de Vinos o la Experiencia Completa: carro eléctrico entre las viñas, cata, una KiBay bien fría y piscina infinita frente a la Bahía de Ocoa. Sin envíos, cada quien elige su día.",
      en: "Give your team a day at the vineyard: gift cards for the Wine Tour or the Full Experience. Nothing to ship, everyone picks their own day." },
    { date: "2026-11-26", photo: "1m9d572JqSdxjhhIc37PghNt0hmJCggOq", theme: "Tu logo en el regalo",
      s2: { type: "hook", eyebrow: "PERSONALIZADO", title: "Tu logo en el brindis de Navidad", accent: "Desde 300 unidades.", body: "Imprimimos el logo de tu empresa y un mensaje para tu equipo.", next: "Cómo funciona" },
      s3: { type: "list", title: "Así de fácil", next: "Empieza aquí", items: [["Cuéntanos", "Cuántos regalos y qué vinos"], ["Recibe tu cotización", "Precio y entrega por correo"], ["Personaliza", "Tu logo y tu mensaje"], ["Brinda", "Lo entregamos en tu oficina"]] },
      s4: { type: "cta", eyebrow: "REGALOS CON TU LOGO", title: "Pide con tiempo", body: "Los pedidos con logo necesitan unos días extra de impresión." },
      es: "Tu logo en el brindis de Navidad de tu equipo ✨\nDesde 300 unidades imprimimos el logo de tu empresa y un mensaje personalizado en tus regalos OcoaBay. Cuéntanos cuántos regalos necesitas y te enviamos la cotización con entrega. Los pedidos con logo necesitan unos días extra: ¡pide con tiempo!",
      en: "Your logo on your team's Christmas toast: from 300 units we print your company logo and a message. Request your quote early." },
    { date: "2026-12-01", photo: "1C4IlO85NARBLFML3B6cWFtlPD8RyLONd", theme: "Fiesta de fin de año",
      s2: { type: "hook", eyebrow: "FIN DE AÑO EN EQUIPO", title: "Cierra el año en el viñedo", accent: "Con todo tu equipo.", body: "Tour, cata, piscina infinita y un brindis con KiBay frente a la Bahía de Ocoa.", next: "El plan" },
      s3: { type: "list", title: "Tu fiesta en OcoaBay", next: "Cotiza tu evento", items: [["Tour entre las viñas"], ["Cata guiada"], ["Comida en el Club House"], ["Brindis con KiBay", "Mango y chinola, bien fría"]] },
      s4: { type: "cta", eyebrow: "EVENTOS DE EMPRESA", title: "Cotiza tu fiesta de fin de año", body: "A solo 1.5 h de Santo Domingo. Te armamos el plan para tu grupo." },
      es: "Cierra el año con tu equipo en el viñedo 🥂\nTour entre las viñas, cata guiada, comida en el Club House, piscina infinita y un brindis con KiBay Espumante frente a la Bahía de Ocoa. A solo 1.5 h de Santo Domingo. Cotiza tu fiesta de fin de año.",
      en: "Close the year with your team at the vineyard: tour, tasting, Club House lunch, infinity pool and a KiBay toast. 90 min from Santo Domingo." },
    { date: "2026-12-03", photo: "16XlV8ZsggB3JlzOLb12gU3Kljb16Jv4I", theme: "Pide con tiempo",
      s2: { type: "hook", eyebrow: "NAVIDAD SE ACERCA", title: "¿Ya tienes los regalos de tu equipo?", accent: "Todavía hay tiempo.", body: "Pide tu cotización esta semana y llega a las fiestas con todo listo.", next: "Opciones" },
      s3: { type: "list", title: "Elige tu regalo", next: "Cotiza hoy", items: [["Cajas de vino", "KiBay, French Colombard y Rosé"], ["Tarjeta de regalo", "Un día en el viñedo"], ["Con tu logo", "Desde 300 unidades"], ["Entrega a tu oficina", "Cotizada a tu medida"]] },
      s4: { type: "cta", eyebrow: "REGALOS CORPORATIVOS", title: "Pide tu cotización hoy", body: "Te respondemos por correo con precio y entrega." },
      es: "La Navidad se acerca… ¿ya tienes los regalos de tu equipo? 🎄\nTodavía hay tiempo: cajas de vino con KiBay Espumante, French Colombard y Rosé, tarjetas de regalo para un día en el viñedo y, desde 300 unidades, tu logo impreso. Pide tu cotización esta semana.",
      en: "Christmas is coming: still time to sort your team's gifts. Wine boxes, vineyard gift cards and custom logos from 300 units. Request your quote this week." },
    { date: "2026-12-08", photo: "1QSICZRT1x5gbEaJq-EY-ufaMbIbKFshc", theme: "Última llamada",
      s2: { type: "hook", eyebrow: "ÚLTIMA SEMANA", title: "El regalo de tu equipo, a tiempo", accent: "Esta es la semana.", body: "Escríbenos hoy para entregar antes de las fiestas.", next: "Último minuto" },
      s3: { type: "list", title: "Aún llegas", next: "Escríbenos hoy", items: [["Cajas de vino", "Cotización con entrega"], ["Tarjeta de regalo", "Llega por correo al instante"], ["KiBay Espumante", "El brindis tropical de la Navidad"]] },
      s4: { type: "cta", eyebrow: "ÚLTIMA LLAMADA", title: "Pide tu cotización hoy", body: "Y si ya no da tiempo, la tarjeta de regalo llega por correo." },
      es: "Última semana para el regalo de Navidad de tu equipo ⏳\nEscríbenos hoy y te enviamos la cotización de tus cajas de vino OcoaBay con entrega. ¿Último minuto? La tarjeta de regalo para un día en el viñedo llega por correo al instante.",
      en: "Last week for your team's Christmas gift: request your quote today, or buy a vineyard gift card that arrives instantly by email." },
  ];

  POSTS.forEach(function (p, i) {
    p.n = i + 1; p.time = "19:00";
    p.s4.box = BOX;
    p.slides = [{ type: "photo", photo: "/social/photos/" + p.photo + ".jpg" }, p.s2, p.s3, p.s4];
    p.caption = p.es + "\n\nPide tu cotización:\n" + LINK + "\n(link en la bio)\n\n🇺🇸 " + p.en + TAIL;
    p.fbText = p.es + "\n\n👉 Pide tu cotización: " + fb(p.n) + "\n\n🇺🇸 " + p.en + "\n\nDisfruta con responsabilidad. +18";
  });

  root.OcoaCampaign = { POSTS: POSTS };
})(typeof window !== "undefined" ? window : globalThis);
