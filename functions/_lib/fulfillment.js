// Store fulfillment options chosen at checkout: home delivery or pickup (no shipping charge).
// Keys match orders.fulfillment_method values used by the admin panel and FULFILLMENT_TEXT (email.js).
export const PICKUP = {
  pickup_santo_domingo: {
    en: { label: "Pickup in Santo Domingo (Evaristo Morales)", where: "Calle Paseo de los Locutores #41 B, Evaristo Morales, Santo Domingo", contact: "Contact: Wilkin, +1 (829) 295-7513" },
    es: { label: "Recoger en Santo Domingo (Evaristo Morales)", where: "Calle Paseo de los Locutores #41 B, Evaristo Morales, Santo Domingo", contact: "Contacto: Wilkin, +1 (829) 295-7513" },
  },
  pickup_ocoabay: {
    en: { label: "Pickup at the OcoaBay winery", where: "OcoaBay, Bahía de Ocoa, Carretera Hatillo Palmar de Ocoa, Azua", contact: "Coordinate by WhatsApp: +1 (809) 866-1007" },
    es: { label: "Recoger en la bodega OcoaBay", where: "OcoaBay, Bahía de Ocoa, Carretera Hatillo Palmar de Ocoa, Azua", contact: "Coordina por WhatsApp: +1 (809) 866-1007" },
  },
};
export const normFulfillment = (v) => (PICKUP[v] ? v : "delivery");
export const isPickup = (v) => !!PICKUP[v];
