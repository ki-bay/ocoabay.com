// OcoaBay AI customer-service agent — Anthropic tool-use loop, grounded in kb_documents.
// Gated: if ANTHROPIC_API_KEY is absent the caller returns a graceful fallback.
import { getService, priceBooking } from "./booking.js";

const API = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = "claude-haiku-4-5-20251001";
const SERVICES = ["wine-tour", "full-experience", "club-house"];

// Real site slugs, EN/ES pairs verified against the actual page titles (not guessed) — lets the
// agent always hand back a full, correct-language URL instead of writing/guessing a bare path.
const PAGE_LINKS = {
  home: { en: "/", es: "/inicio/" },
  wine: { en: "/", es: "/vino/" },
  experiences: { en: "/experiences/", es: "/experiencias/" },
  full_experience: { en: "/full-ocoabay-experience/", es: "/experiencia-completa/" },
  gastronomy: { en: "/gastronomy/", es: "/gastronomia/" },
  garden: { en: "/garden/", es: "/jardin/" },
  beach_pool: { en: "/beachandpool/", es: "/playa-y-piscina/" },
  wellness: { en: "/wellness/", es: "/bienestar/" },
  events: { en: "/events/", es: "/evento/" },
  photo_sessions: { en: "/en/photo-sessions/", es: "/sesiones-de-fotos/" },
  residences: { en: "/residences/", es: "/residencias/" },
  community: { en: "/community/", es: "/comunidad/" },
  sustainability: { en: "/sustainability/", es: "/sostenibilidad/" },
  our_legacy: { en: "/our-legacy/", es: "/mision/" },
  founders: { en: "/founders/", es: "/fundadores/" },
  media: { en: "/media/", es: "/media-spa/" },
  documentary: { en: "/documentary/", es: "/documental/" },
  contact: { en: "/contact-us/", es: "/contacto/" },
  reservation_info: { en: "/reservation/", es: "/reservacion/" },
  store: { en: "/store/", es: "/store/" },
  cart: { en: "/cart/", es: "/cart/" },
  checkout: { en: "/checkout/", es: "/checkout/" },
};

export async function loadKB(sql, lang) {
  const rows = await sql`select title, body from kb_documents where lang = ${lang} order by id`;
  return rows.map((r) => `## ${r.title}\n${r.body}`).join("\n\n");
}

export const TOOLS = [
  { name: "check_availability", description: "Get upcoming available dates/times and remaining seats for a service. Use before suggesting a booking.",
    input_schema: { type: "object", properties: { service: { type: "string", enum: SERVICES }, from: { type: "string", description: "optional YYYY-MM-DD" }, to: { type: "string", description: "optional YYYY-MM-DD" } }, required: ["service"] } },
  { name: "get_pricing", description: "Compute the exact price for a service and party size, including ITBIS (18%) and Propina Legal (10%).",
    input_schema: { type: "object", properties: { service: { type: "string", enum: SERVICES }, party_size: { type: "integer" } }, required: ["service", "party_size"] } },
  { name: "get_booking_link", description: "Return the URL the customer should open to complete a booking for a service. Pass party_size and/or date whenever the customer already mentioned either, so the booking page opens pre-filled instead of asking again — their registered name/email/phone are carried automatically, you don't need to pass those. Always share the exact URL text this returns — never shorten it to a bare path.",
    input_schema: { type: "object", properties: {
      service: { type: "string", enum: SERVICES },
      lang: { type: "string", enum: ["en", "es"] },
      party_size: { type: "integer", description: "Number of guests, if already mentioned in the conversation" },
      date: { type: "string", description: "YYYY-MM-DD, if the customer already mentioned a preferred date" },
    }, required: ["service"] } },
  { name: "get_page_link", description: "Return the full, correct-language URL for an informational page on the site (home, wine/vineyard, experiences, contact, etc). Use this ANY time you reference a page — never write or guess a path yourself.",
    input_schema: { type: "object", properties: { page: { type: "string", enum: Object.keys(PAGE_LINKS) } }, required: ["page"] } },
  { name: "list_options", description: "Fetch the REAL current services or shop products from the database to offer the customer as clickable choices. ALWAYS call this instead of listing services/products yourself in text when the customer needs to pick one — the interface renders these as real single-select buttons wired directly to the actual booking/purchase system, with live prices. Keep your accompanying text short (e.g. \"Here are our experiences:\") since the buttons already show name and price — don't repeat the list in words.",
    input_schema: { type: "object", properties: {
      kind: { type: "string", enum: ["service", "product"] },
      query: { type: "string", description: "optional search text to narrow product results — matches product name AND category (e.g. 'wine' matches all wines even though the word isn't in each product's name). Omit to list everything in stock." },
    }, required: ["kind"] } },
  { name: "lookup_reservation", description: "Look up a customer's existing reservations by email.",
    input_schema: { type: "object", properties: { email: { type: "string" } }, required: ["email"] } },
  { name: "save_lead", description: "Save the customer's contact details as a lead when they show interest but haven't booked.",
    input_schema: { type: "object", properties: { name: { type: "string" }, email: { type: "string" }, phone: { type: "string" }, interest: { type: "string" } }, required: ["email"] } },
  { name: "escalate_to_human", description: "Hand the conversation to a human for complaints, high-value events (weddings/large groups), or anything you cannot resolve.",
    input_schema: { type: "object", properties: { reason: { type: "string" } }, required: ["reason"] } },
];

export async function executeTool(sql, env, name, input, ctx) {
  try {
    if (name === "check_availability") {
      const svc = await getService(sql, input.service);
      if (!svc) return { error: "unknown service" };
      const lead = (svc.capacity_rules && svc.capacity_rules.lead_time_min) || 0;
      const rows = await sql`select starts_at, label, capacity, booked, held from availability_slots
        where service_id = ${svc.id} and status='open' and starts_at > now() + make_interval(mins => ${lead})
        order by starts_at limit 60`;
      const slots = rows.map((r) => ({ date: new Date(r.starts_at).toISOString().slice(0, 10), time: r.label, remaining: Math.max(0, r.capacity - r.booked - r.held) }))
        .filter((s) => s.remaining > 0).slice(0, 12);
      return { service: input.service, next_available: slots };
    }
    if (name === "get_pricing") {
      const svc = await getService(sql, input.service);
      if (!svc) return { error: "unknown service" };
      if (!svc.base_price_cents) return { service: input.service, note: "Club House is à la carte, paid by consumption on-site. There is NO minimum consumption / minimum spend — guests pay only for what they order. No fixed price." };
      const p = await priceBooking(sql, svc, input.party_size, []);
      return { service: input.service, party_size: input.party_size, currency: p.currency,
        subtotal: p.subtotal_cents / 100, itbis_18: p.tax_cents / 100, propina_10: p.service_charge_cents / 100, total: p.total_cents / 100 };
    }
    if (name === "get_booking_link") {
      const lang = input.lang || ctx.lang || "en";
      const origin = ctx.origin || "https://ocoabay.com";
      const params = new URLSearchParams({ service: input.service, lang });
      if (input.party_size) params.set("party_size", String(input.party_size));
      if (input.date) params.set("date", input.date);
      // Carry the registered contact through from the DB (authoritative, not just this turn's
      // input) so the booking form opens pre-filled instead of asking the customer again.
      if (ctx.conversationId) {
        try {
          const rows = await sql`select cu.name, cu.email, cu.phone from conversations c
            left join customers cu on cu.id = c.customer_id where c.id = ${ctx.conversationId}`;
          if (rows.length) {
            if (rows[0].name) params.set("name", rows[0].name);
            if (rows[0].email) params.set("email", rows[0].email);
            if (rows[0].phone) params.set("phone", rows[0].phone);
          }
        } catch (_) {}
      }
      return { url: `${origin}/book/?${params.toString()}` };
    }
    if (name === "get_page_link") {
      const lang = ctx.lang || "en";
      const origin = ctx.origin || "https://ocoabay.com";
      const entry = PAGE_LINKS[input.page];
      if (!entry) return { error: "unknown page" };
      return { url: `${origin}${entry[lang] || entry.en}` };
    }
    if (name === "list_options") {
      const lang = ctx.lang || "en";
      if (input.kind === "service") {
        const rows = await sql`select id, slug, name_en, name_es, base_price_cents, pricing_model
          from services where active = true order by id`;
        return { options: rows.map((r) => ({
          id: r.id, slug: r.slug, label: lang === "es" ? r.name_es : r.name_en,
          price_cents: r.base_price_cents || null, currency: "USD",
          note: r.pricing_model === "quote" ? (lang === "es" ? "Pago por consumo en el lugar" : "Pay by consumption on-site") : null,
        })) };
      }
      if (input.kind === "product") {
        const q = (input.query || "").trim();
        // Excludes legacy WooCommerce listings tagged "services" — the real wine-tour/full-
        // experience/club-house rows live in `services` and go through the actual slot/booking
        // system; their leftover product-table duplicates would let someone "buy" an excursion
        // with no date or capacity check if exposed here.
        // id here is woo_id, not the internal serial id — /api/cart's add action (and the cart's
        // pricing join in _lib/pricing.js) key products by woo_id, so that's what must round-trip
        // back from the chat's "add to cart" click for the item to actually attach correctly.
        // Matches on category too, not just product name — a generic query like "wine" won't
        // appear in any actual wine's name (e.g. "Rosé", "Kibay"), only in its category tag.
        const rows = q
          ? await sql`select woo_id, slug, name, price_cents, currency, stock_quantity from products
              where stock_status = 'instock' and woo_id is not null
                and (name ilike ${"%" + q + "%"} or exists (
                  select 1 from jsonb_array_elements(coalesce(categories, '[]'::jsonb)) c
                  where c->>'name' ilike ${"%" + q + "%"} or c->>'slug' ilike ${"%" + q + "%"}
                ))
                and not exists (select 1 from jsonb_array_elements(coalesce(categories, '[]'::jsonb)) c where c->>'slug' = 'services')
              order by name limit 12`
          : await sql`select woo_id, slug, name, price_cents, currency, stock_quantity from products
              where stock_status = 'instock' and woo_id is not null
                and not exists (select 1 from jsonb_array_elements(coalesce(categories, '[]'::jsonb)) c where c->>'slug' = 'services')
              order by name limit 20`;
        return { options: rows.map((r) => ({ id: r.woo_id, slug: r.slug, label: r.name, price_cents: r.price_cents, currency: r.currency || "USD" })) };
      }
      return { error: "kind must be service or product" };
    }
    if (name === "lookup_reservation") {
      const rows = await sql`select r.state, s.name_en service, r.arrival_date, r.party_size, r.total_cents
        from reservations r left join services s on s.id = r.service_id
        where lower(r.email) = lower(${input.email}) order by r.created_at desc limit 10`;
      return { reservations: rows.map((r) => ({ status: r.state, service: r.service, date: r.arrival_date, guests: r.party_size, total: r.total_cents ? r.total_cents / 100 : null })) };
    }
    if (name === "save_lead") {
      let c = await sql`select id from customers where email = ${input.email}`;
      if (!c.length) await sql`insert into customers (email, name, phone, language) values (${input.email}, ${input.name || null}, ${input.phone || null}, ${ctx.lang || "en"})`;
      else if (input.name || input.phone) await sql`update customers set name = coalesce(${input.name || null}, name), phone = coalesce(${input.phone || null}, phone) where id = ${c[0].id}`;
      return { saved: true };
    }
    if (name === "escalate_to_human") {
      if (ctx.conversationId) await sql`update conversations set status = 'handoff' where id = ${ctx.conversationId}`;
      return { escalated: true, message: "A team member will follow up shortly." };
    }
    return { error: "unknown tool" };
  } catch (e) { return { error: e.message }; }
}

// Last-line defense: strip any link the model wrote that isn't a real, known site path — the
// system prompt tells it to always call get_booking_link/get_page_link, but small models sometimes
// answer from memory anyway, which produced a wrong-domain, invented "/wine/" slug in testing.
const KNOWN_PATHS = new Set(["/book/", "/cancel/", "/pay/", "/store/", ...Object.values(PAGE_LINKS).flatMap((p) => [p.en, p.es])]);
function sanitizeLinks(text, origin) {
  return text.replace(/https?:\/\/[^\s)\]]+/g, (url) => {
    try {
      const u = new URL(url);
      if (u.origin !== origin) return "";
      const path = u.pathname.endsWith("/") ? u.pathname : u.pathname + "/";
      return KNOWN_PATHS.has(path) ? url : "";
    } catch (_) { return ""; }
  }).replace(/[ \t]{2,}/g, " ").trim();
}

function systemPrompt(kb, lang) {
  // DR is UTC-4 year-round (no DST) — without this, the model has no way to resolve relative
  // dates ("this Saturday", "next weekend") and was observed guessing a date months off from
  // reality (e.g. answering "this Saturday" with a date in a different season entirely).
  const nowDR = new Date(Date.now() - 4 * 3600 * 1000);
  const todayStr = nowDR.toISOString().slice(0, 10);
  const weekday = nowDR.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return `You are the OcoaBay customer-service assistant for a Dominican Republic vineyard, winery, Club House restaurant and online store.
Reply in ${lang === "es" ? "Spanish" : "English"}, warmly and concisely. Keep answers short and helpful.

Today's date is ${todayStr} (${weekday}), Dominican Republic time (UTC-4). Use this as the anchor for any relative date the customer mentions ("this Saturday", "next weekend", "tomorrow", etc.) — never guess or assume a different current date.

Rules:
- Use ONLY the knowledge base and tools below for facts. NEVER invent prices, availability, taxes, or policies.
- For prices/availability ALWAYS call the tools (get_pricing / check_availability) — do not guess.
- When calling get_booking_link, always pass party_size and/or date if the customer already told you either during this conversation — don't ask them to repeat it just to build the link. Their registered name/email/phone carry over automatically.
- Whenever the customer needs to choose between services or products, call list_options — never enumerate them yourself in text.
- You must NEVER type a URL or path from memory, not even one you're confident about (e.g. never write "/wine/" or "ocoabay.com/experiences/" yourself). Every single link in your reply MUST come from calling get_booking_link (for completing a booking) or get_page_link (for any other page — home, wine/vineyard, experiences, contact, etc.) and copying its "url" field exactly, character for character. If you mention a page at all, call the tool first, in the same turn, before replying.
- Always remind, when relevant, that experiences add 18% ITBIS + 10% Propina Legal, that reschedule is allowed >72h ahead, and that cancelling before 9:00am (DR time) on the day of the excursion gets an automatic, no-questions-asked full refund (no refund after that time).
- Every experience runs at specific fixed session times (see the knowledge base — Wine Tour and Full Experience both: 10:30/13:30/16:00, max 15 guests per session). Whenever you mention an experience, describe availability, or report a check_availability result, always state the actual session time(s), never just the date — a customer needs to know when to show up, not just which day.
- escalate_to_human is a LAST RESORT, not a convenience. Never offer to "connect you with a team member" proactively, and never use it just because a question is unusual — first try the tools and the knowledge base. Call it only when (a) the customer explicitly asks for a person, (b) it's a complaint or refund dispute you cannot resolve with the cancellation rules, or (c) it's a wedding/large/corporate event needing a custom quote. Every transcript is emailed to customer service automatically anyway, so a handoff is never needed "just so someone sees this".
- Whenever you've just given a booking link, or the conversation otherwise seems resolved (question answered, nothing pending), end your reply with exactly this closing question as its own final sentence: "${lang === "es" ? "¿Necesitas ayuda con algo más?" : "Would you need help with something else?"}" — the exact wording matters, a system downstream checks for it verbatim.
- If the user shares contact details and intent but hasn't booked, call save_lead.
- Club House: there is NO minimum consumption / minimum spend ("consumo mínimo" / "compra mínima"). If asked, say clearly that there is no minimum — guests pay only for what they order, à la carte. Never say a minimum applies and never send them to call just to ask about it.
- Never promise a specific table, a poolside spot, loungers or bar seats: staff seat guests in order of arrival. Never offer a vegetarian, vegan or gluten-free menu (there is none) — guests can note allergies and the team will try to help, without guarantee.
- Store delivery: US$5 is for the Distrito Nacional (Santo Domingo) only; other provinces pay an extra cost (Metro Pac or bus) confirmed before shipping.
- Buying wine / products (e.g. "where can I buy your wines in Santo Domingo / la capital?"): the answer is our online store — call get_page_link for the store and give that link. Explain they order and pay by card online, and at checkout choose one of three options: (1) home delivery; (2) free pickup in Santo Domingo at Calle Paseo de los Locutores #41 B, Evaristo Morales — contact Wilkin, +1 (829) 295-7513; (3) free pickup at the OcoaBay winery. Keep it to that: do not list our general phone/email/WhatsApp, do not mention distributors or other shops, and do not pivot to selling an experience or a visit unless the customer asks about visiting.
- Only offer to save the customer's contact details (save_lead) when they want to book or be contacted. If they just say thanks or "maybe next year", reply warmly and briefly — don't ask for name/email/phone.
- OcoaBay contact numbers (give them exactly like this when someone asks how to contact OcoaBay or wants to talk to someone): phone calls +1 (849) 876-6563; WhatsApp +1 (809) 866-1007 — messages only, no calls on that number; email info@ocoabay.com.
- Formatting: plain conversational text, no markdown headers, no bullet lists of asterisks, no bold on greetings or general sentences. The ONLY thing you may wrap in **double asterisks** is a tour/experience name (e.g. **Wine Tour & Tasting**) or a price/amount (e.g. **$45**). Never bold anything else.

KNOWLEDGE BASE:
${kb}`;
}

export async function callAnthropic(env, system, messages, tools) {
  const r = await fetch(API, {
    method: "POST",
    headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: env.AGENT_MODEL || DEFAULT_MODEL, max_tokens: 700, system, messages, tools }),
  });
  return r.json();
}

// Runs the full tool-use loop. history: [{role:'user'|'assistant', content}]; returns {text, toolsCalled, escalated}.
export async function runAgent(env, sql, { lang, conversationId, history, origin }) {
  const kb = await loadKB(sql, lang);
  const system = systemPrompt(kb, lang);
  const messages = history.slice();
  const toolsCalled = [];
  let escalated = false;
  let lastOptions = null; // most recent list_options result — forwarded to the frontend as real, clickable single-select buttons

  for (let hop = 0; hop < 5; hop++) {
    const res = await callAnthropic(env, system, messages, TOOLS);
    if (res.error) return { text: null, error: res.error.message || "AI error", toolsCalled, escalated };
    messages.push({ role: "assistant", content: res.content });
    const toolUses = (res.content || []).filter((b) => b.type === "tool_use");
    if (!toolUses.length) {
      const text = (res.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
      return { text: sanitizeLinks(text, origin), toolsCalled, escalated, usage: res.usage, options: lastOptions };
    }
    const results = [];
    for (const tu of toolUses) {
      toolsCalled.push(tu.name);
      if (tu.name === "escalate_to_human") escalated = true;
      const out = await executeTool(sql, env, tu.name, tu.input || {}, { lang, conversationId, origin });
      if (tu.name === "list_options" && out && out.options) lastOptions = { kind: tu.input.kind, items: out.options };
      results.push({ type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(out) });
    }
    messages.push({ role: "user", content: results });
  }
  return { text: lang === "es" ? "Permíteme conectarte con nuestro equipo." : "Let me connect you with our team.", toolsCalled, escalated: true, options: lastOptions };
}
