// Seed/refresh the AI knowledge base (kb_documents), EN + ES. Idempotent. Run: node db/seed-kb.mjs
import { neon } from "@neondatabase/serverless";
import fs from "fs";
const raw = fs.readFileSync(".dev.vars", "utf8").match(/^DATABASE_URL=(.+)$/m)[1].trim().replace(/^["']|["']$/g, "");
let sql; try { sql = neon(raw); } catch { console.log("conn fail"); process.exit(1); }

const DOCS = [
  { slug: "about", lang: "en", title: "About OcoaBay", body:
    `OcoaBay is a vineyard and winery in Bahía de Ocoa, Azua, Dominican Republic — producer of the first wine made in the DR from locally grown grapes. We offer guided wine experiences, a farm-to-table Club House restaurant with pool, and an online store of wines and organic products. Languages: English and Spanish. Operating days for experiences and the Club House: Saturday, Sunday, and Dominican Republic national holidays.` },
  { slug: "about", lang: "es", title: "Sobre OcoaBay", body:
    `OcoaBay es un viñedo y bodega en Bahía de Ocoa, Azua, República Dominicana — productor del primer vino hecho en RD con uvas cultivadas localmente. Ofrecemos experiencias guiadas de vino, un restaurante Club House de la granja a la mesa con piscina, y una tienda en línea de vinos y productos orgánicos. Idiomas: español e inglés. Días de operación para experiencias y Club House: sábados, domingos y feriados nacionales de República Dominicana.` },

  { slug: "experiences", lang: "en", title: "Experiences & prices", body:
    `WINE TOUR EXPERIENCE — USD $65 per person (+ taxes). 90 minutes. Guided tasting of OcoaBay wines and a cheese table with our signature organic jams, plus an electric-car tour of the vineyards and the bodega. Available in three daily sessions: 10:30, 14:00 and 16:00 (each up to 18 guests).
FULL OCOABAY EXPERIENCE — USD $145 per person (+ taxes). Includes the Wine Tour plus a welcome toast, a 3-course organic wood-oven menu (choice per person), and use of the pool and Club House from 11:00 to 18:30. Available at 14:00 and 16:00 (each up to 18 guests).
OCOABAY CLUB HOUSE — reservation only, pay by consumption (à la carte, minimum purchase). Farm-to-table wood-oven cuisine and use of the pool and Club House from 11:00 to 18:30. Up to 100 guests per day; no fixed time slot.
To book: use the booking page at /book/ or any experience page. Taxes below.` },
  { slug: "experiences", lang: "es", title: "Experiencias y precios", body:
    `EXPERIENCIA TOUR DE VINOS — USD $65 por persona (+ impuestos). 90 minutos. Cata guiada de vinos OcoaBay y mesa de quesos con nuestras mermeladas orgánicas, más un recorrido en carro eléctrico por los viñedos y la bodega. Tres sesiones diarias: 10:30, 14:00 y 16:00 (hasta 18 personas cada una).
EXPERIENCIA COMPLETA OCOABAY — USD $145 por persona (+ impuestos). Incluye el Tour de Vinos más un brindis de bienvenida, un menú orgánico de 3 tiempos al horno de leña (a elección por persona), y uso de la piscina y el Club House de 11:00 a 18:30. Disponible a las 14:00 y 16:00 (hasta 18 personas cada una).
OCOABAY CLUB HOUSE — solo con reserva, pago por consumo (à la carte, compra mínima). Cocina de la granja a la mesa al horno de leña y uso de la piscina y Club House de 11:00 a 18:30. Hasta 100 personas por día; sin horario fijo.
Para reservar: usa /book/ o cualquier página de experiencia. Impuestos abajo.` },

  { slug: "taxes-policy", lang: "en", title: "Taxes & booking policy", body:
    `TAXES on experiences and dining: 18% ITBIS (government tax) + 10% Propina Legal (mandatory legal service charge that goes to staff; dine-in / on-premises only). So a $65 Wine Tour totals $83.20 per person; a $145 Full Experience totals $185.60 per person. The online store charges 18% ITBIS only (shipped products are not subject to the 10% service charge).
PAYMENT: pay online in USD or Dominican Pesos (DOP) — the exchange rate updates daily, so the peso amount is always current. You can pay 100% now, or a 25% deposit now with the remaining 75% due before arrival (a secure link to pay the balance is emailed to you).
CANCELLATION & REFUND POLICY: reschedule is allowed up to 72 hours before your reservation. You can also cancel and get an automatic, no-questions-asked full refund any time up until 9:00am (Dominican Republic time) on the day of your excursion. After 9:00am on the day of the excursion, cancellations are still accepted but no refund is issued. Prepaid experiences (Wine Tour, Full Experience) are paid online; the Club House is paid on-site by consumption.` },
  { slug: "taxes-policy", lang: "es", title: "Impuestos y política de reservas", body:
    `IMPUESTOS en experiencias y restaurante: 18% ITBIS (impuesto) + 10% Propina Legal (cargo por servicio obligatorio que va al personal; solo consumo en el lugar). Un Tour de Vinos de $65 totaliza $83.20 por persona; una Experiencia Completa de $145 totaliza $185.60 por persona. La tienda en línea cobra solo 18% ITBIS (los productos enviados no llevan el 10%).
PAGO: paga en línea en USD o en pesos dominicanos (DOP) — la tasa de cambio se actualiza a diario, así que el monto en pesos siempre está al día. Puedes pagar el 100% ahora, o un depósito del 25% ahora con el 75% restante antes de tu llegada (se te envía por correo un enlace seguro para pagar el saldo).
POLÍTICA DE CANCELACIÓN Y REEMBOLSO: se permite reprogramar hasta 72 horas antes. También puedes cancelar y recibir un reembolso automático completo, sin preguntas, en cualquier momento hasta las 9:00am (hora de República Dominicana) del día de tu excursión. Después de las 9:00am del día de la excursión, la cancelación se acepta pero no aplica reembolso. Las experiencias prepagas (Tour de Vinos, Experiencia Completa) se pagan en línea; el Club House se paga en el lugar por consumo.` },

  { slug: "location-contact", lang: "en", title: "Location & contact", body:
    `Location: Bahía de Ocoa, Carretera Hatillo Palmar de Ocoa, Azua 71003, Dominican Republic. Phone: +1 (849) 876-6563 and +1 (829) 745-0036. Reach us via the website chat, WhatsApp, Instagram or the contact form. Open Saturday, Sunday, and Dominican Republic national holidays.` },
  { slug: "location-contact", lang: "es", title: "Ubicación y contacto", body:
    `Ubicación: Bahía de Ocoa, Carretera Hatillo Palmar de Ocoa, Azua 71003, República Dominicana. Teléfono: +1 (849) 876-6563 y +1 (829) 745-0036. Contáctanos por el chat del sitio, WhatsApp, Instagram o el formulario de contacto. Abierto sábados, domingos y feriados nacionales.` },

  { slug: "store", lang: "en", title: "Online store", body:
    `The OcoaBay store sells our wines and signature organic products (jams, honey). Prices in USD. Shipping within the Dominican Republic is a $5 flat rate; tax is 18% ITBIS. Browse at /store/ or /products/. Checkout is online.` },
  { slug: "store", lang: "es", title: "Tienda en línea", body:
    `La tienda OcoaBay vende nuestros vinos y productos orgánicos (mermeladas, miel). Precios en USD. El envío dentro de República Dominicana tiene tarifa fija de $5; impuesto 18% ITBIS. Explora en /store/ o /products/. Pago en línea.` },

  { slug: "faq", lang: "en", title: "FAQ", body:
    `Q: How do I book? Use /book/ (choose Wine Tour, Full Experience or Club House), pick a date and time, enter guests and details. Q: Can I get a refund? Yes — cancel any time before 9:00am (Dominican Republic time) on the day of your excursion for an automatic, no-questions-asked full refund. After that, cancellations are accepted but not refunded. You may also reschedule up to 72h ahead. Q: Are children/dietary needs handled? Mention dietary needs in your booking; the Full Experience menu can accommodate choices. Q: Languages? English and Spanish. Q: Days open? Saturday, Sunday, and Dominican Republic national holidays.` },
  { slug: "faq", lang: "es", title: "Preguntas frecuentes", body:
    `P: ¿Cómo reservo? Usa /book/ (elige Tour de Vinos, Experiencia Completa o Club House), elige fecha y hora, indica huéspedes y datos. P: ¿Hay reembolsos? Sí — cancela en cualquier momento antes de las 9:00am (hora de República Dominicana) del día de tu excursión y recibe un reembolso automático completo, sin preguntas. Después de esa hora, se acepta la cancelación pero no aplica reembolso. También puedes reprogramar con más de 72h de anticipación. P: ¿Necesidades dietéticas? Indícalas en tu reserva; el menú de la Experiencia Completa admite opciones. P: ¿Idiomas? Español e inglés. P: ¿Días? Sábados, domingos y feriados nacionales.` },
];

let n = 0;
for (const d of DOCS) {
  await sql`insert into kb_documents (slug, lang, title, body, tags) values (${d.slug}, ${d.lang}, ${d.title}, ${d.body}, ${d.tags || null})
    on conflict (slug, lang) do update set title = excluded.title, body = excluded.body, updated_at = now()`;
  n++;
}
const c = await sql`select count(*)::int n from kb_documents`;
console.log(`upserted ${n} docs; kb_documents now: ${c[0].n}`);
