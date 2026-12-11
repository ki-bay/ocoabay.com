// Pages middleware:
//  (0) Geo-based language default for the homepage only, once per visitor — Spanish by default
//      (matches OcoaBay's home market), English only for confirmed English-speaking countries.
//      Cloudflare populates request.cf.country from the edge automatically, no external lookup
//      needed. A one-time cookie makes this a nudge, not a loop: once set, manual navigation
//      (e.g. clicking the language-flag links) is always respected, in either direction.
//  (1) Cutover guard — noindex while served from *.pages.dev (auto-lifts on the custom domain).
//  (2) Injects the chat widget (CSS+JS) into HTML pages, except /admin. Asset-only, no mirror edits.
//  (3) Language: every page knows the visitor's language (ES/EN) and keeps it (see applyLanguage).
import { ES, EN, attrEs, ES_TO_EN, EN_TO_ES } from "./_lib/i18n-shop.js";
import { kibayFooter, kibaySection, ORG_BRAND_LD } from "./_lib/kibay-links.js";
import { neon } from "@neondatabase/serverless";

const ENGLISH_COUNTRIES = new Set(["US", "CA", "GB", "AU", "NZ", "IE"]);
const GEO_COOKIE = "ocoa_geo_redirected";
const LANG_COOKIE = "ocoa_lang";

// ---------- language ----------
// Spanish and English pages are separate copies (PAIRS in i18n-shop.js); the shop, cart, checkout,
// product, booking, privacy and terms pages exist once and follow the saved language.
function pathLang(p) {
  if (p === "/" || p === "/index.html" || p.startsWith("/en/")) return "en";
  const seg = "/" + (p.split("/")[1] || "") + "/";
  if (ES_TO_EN[seg]) return "es";
  if (EN_TO_ES[seg]) return "en";
  return null;
}
const cookieLang = (request) => { const m = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)ocoa_lang=(es|en)/); return m ? m[1] : null; };
function resolveLang(request, url) {
  const q = url.searchParams.get("lang");
  const fromPath = pathLang(url.pathname);
  const lang = q === "es" || q === "en" ? q : fromPath || cookieLang(request) || (ENGLISH_COUNTRIES.has((request.cf && request.cf.country) || "") ? "en" : "es");
  // Remember it whenever the page itself says which language it is (or ?lang= asked for one).
  const remember = (q === "es" || q === "en" || fromPath) && cookieLang(request) !== lang;
  return { lang, shared: !fromPath, remember };
}
// The same page in the other language (null = no counterpart: stay and switch with ?lang=).
function counterpart(pathname, lang) {
  const p = pathname.replace(/index\.html$/, "");
  const seg = "/" + (p.split("/")[1] || "") + "/";
  if (lang === "es") { const t = ES_TO_EN[p] || (p === seg && ES_TO_EN[seg]); return t === "/" ? "/?lang=en" : t || null; }
  return EN_TO_ES[p] || (p === seg && EN_TO_ES[seg]) || null;
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENTITIES[e.toLowerCase()] ?? m));
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Swaps whole text nodes whose (decoded, whitespace-collapsed) text is a dictionary key. Text arrives in
// chunks: buffer until the node's last chunk, then write it back (translated or untouched).
function textSwapper(dict) {
  let buf = "";
  return {
    text(t) {
      buf += t.text;
      if (!t.lastInTextNode) { t.remove(); return; }
      const raw = buf; buf = "";
      const tr = raw.length < 4000 && dict[decode(raw).replace(/\s+/g, " ").trim()];
      if (tr) t.replace(raw.match(/^\s*/)[0] + escHtml(tr) + raw.match(/\s*$/)[0], { html: true });
      else if (raw) t.replace(raw, { html: true });
    },
  };
}

function applyLanguage(res, url, { lang, shared }) {
  const es = lang === "es";
  let rw = new HTMLRewriter()
    .on("html", { element(e) { e.setAttribute("lang", es ? "es-DO" : "en-US"); e.setAttribute("data-ocoa-lang", lang); } })
    // Header flag: Spanish pages link the US flag to "/", English pages the Dominican flag to "/inicio/".
    .on('a[href="/"], a[href="/inicio/"]', { element(e) {
      const href = e.getAttribute("href");
      const isFlagHref = shared ? href === "/inicio/" : (es ? href === "/" : href === "/inicio/");
      if (!isFlagHref) { if (shared && es && EN_TO_ES[href]) e.setAttribute("href", EN_TO_ES[href]); return; }
      if (shared) { const u = new URL(url); u.searchParams.set("lang", es ? "en" : "es"); e.setAttribute("href", u.pathname + u.search); }
      else { const c = counterpart(url.pathname, lang); if (c) e.setAttribute("href", c); }
    } });
  if (shared) {
    // The shop pages are built with the English header: on Spanish show the US flag (switch to English).
    // /products/ category tiles have the words baked into the picture: Spanish versions ("Servicios", "Productos").
    if (es) rw = rw.on('img[src*="4508841795"], img[src*="4508836799"]', { element(e) {
      const sw = (v) => v.replace(/(4508841795|4508836799)((?:-\d+x\d+)?)\.png/g, "$1-es$2.png");
      for (const a of ["src", "srcset", "data-src"]) { const v = e.getAttribute(a); if (v) e.setAttribute(a, sw(v)); }
      e.setAttribute("alt", (e.getAttribute("src") || "").includes("4508841795") ? "Servicios" : "Productos");
    } });
    if (es) rw = rw.on('img[src$="domflag.webp"]', { element(e) { e.setAttribute("src", "/wp-content/uploads/2025/06/en.webp"); e.removeAttribute("srcset"); e.removeAttribute("sizes"); } });
    rw = rw.onDocument(textSwapper(es ? ES : EN));
    if (es) {
      rw = rw
        .on("a[href]", { element(e) { const h = e.getAttribute("href"); if (h !== "/" && h !== "/inicio/" && EN_TO_ES[h]) e.setAttribute("href", EN_TO_ES[h]); } })
        .on("[placeholder], [aria-label], input[type=submit][value], input[type=button][value], input[name=country][value]", { element(e) {
          for (const a of ["placeholder", "aria-label", "value"]) { const v = e.getAttribute(a); const t = v && attrEs(decode(v).trim()); if (t) e.setAttribute(a, t); }
        } });
    }
  }
  return rw.transform(res);
}

async function finalize(context, url) {
  let res = await context.next();
  const isPage = (res.headers.get("content-type") || "").includes("text/html") && !url.pathname.startsWith("/admin") && !url.pathname.startsWith("/api/");
  const L = isPage ? resolveLang(context.request, url) : null;
  const headers = new Headers(res.headers);
  if (url.hostname.endsWith(".pages.dev")) headers.set("X-Robots-Tag", "noindex, nofollow");
  const ct = headers.get("content-type") || "";
  if (ct.includes("text/html")) {
    // The chat-widget injection (below) happens per-request in this middleware, not baked into
    // the static asset — the edge cache was observed serving pre-injection HTML (cf-cache-status:
    // HIT, zero Worker invocations) across multiple pages, silently dropping the widget site-wide.
    // Force every HTML response through the Worker on every request. (Must be set BEFORE the
    // Response below is constructed — Headers are copied at construction time.)
    headers.set("Cache-Control", "no-store");
  }
  res = new Response(res.body, { status: res.status, statusText: res.statusText, headers });

  // Home pages (EN "/" + "/index.html", ES "/inicio/") also get the video promo card that replaced
  // the old Elementor popup #452.
  if (ct.includes("text/html") && ["/", "/index.html", "/inicio/", "/inicio/index.html"].includes(url.pathname)) {
    res = new HTMLRewriter()
      .on("head", { element(e) { e.append('<link rel="stylesheet" href="/assets/promo-video.css">', { html: true }); } })
      .on("body", { element(e) { e.append('<script src="/assets/promo-video.js" defer></script>', { html: true }); } })
      .transform(res);
  }

  if (ct.includes("text/html") && !url.pathname.startsWith("/admin")) {
    res = new HTMLRewriter()
      .on("head", { element(e) { e.append('<link rel="stylesheet" href="/assets/chat.css?v=6"><link rel="stylesheet" href="/assets/elementor-fallback.css">', { html: true }); } })
      .on("body", { element(e) { e.append('<script src="/assets/chat.js?v=5" defer></script><script src="/assets/elementor-fallback.js" defer></script>', { html: true }); } })
      .transform(res);
  }
  if (L) {
    // Payment is card-only via Stripe at checkout: drop the old WooCommerce PayPal button + its scripts/styles
    // still baked into the static product pages (it showed a "Pay with PayPal" button that led nowhere).
    const drop = { element(e) { e.remove(); } };
    // Sold out (staff toggle in admin > Productos / Stock): no add-to-cart / buy-now on the product page.
    let soldOut = false;
    const pm = url.pathname.match(/^\/product\/([^/]+)\/?$/);
    if (pm && context.env.DATABASE_URL) {
      try { const [p] = await neon(context.env.DATABASE_URL)`select stock_status from products where slug = ${pm[1]}`; soldOut = !!p && p.stock_status === "outofstock"; } catch (_) {}
    }
    const soldOutHtml = `<p class="stock out-of-stock ocoa-soldout">${L.lang === "es" ? "Agotado por ahora · escríbenos por WhatsApp al +1 (809) 866-1007 para saber cuándo vuelve." : "Sold out for now · WhatsApp us at +1 (809) 866-1007 to know when it's back."}</p>`;
    if (soldOut) res = new HTMLRewriter()
      .on("form.cart", { element(e) { e.replace(soldOutHtml, { html: true }); } })
      .on(".ppc-button-wrapper", drop)
      .on("p.stock.in-stock", drop)
      .transform(res);
    res = new HTMLRewriter()
      .on('script[id^="ppcp"], script[src*="woocommerce-paypal-payments"], link[href*="woocommerce-paypal-payments"]', drop)
      .on(".ppcp-messages", drop)
      // ...and put a card "buy now" button (Stripe checkout) where the PayPal button was. cart.js handles it.
      .on(".ppc-button-wrapper", { element(e) {
        e.replace(`<button type="button" class="ocoa-btn ocoa-btn-primary ocoa-buynow" data-ocoa-buynow>${L.lang === "es" ? "Comprar ahora · pago con tarjeta" : "Buy now · pay by card"}</button>`, { html: true });
      } })
      .transform(res);
    // Sister site kibay.com.do: one footer line everywhere, a KiBay section on the wine + KiBay pages,
    // and the KiBay brand on OcoaBay's Organization schema.
    const KIBAY_PAGES = ["/vino/", "/wine/", "/product/kibay/"];
    let footDone = false;
    // hreflang pairs (ES <-> EN pages) so Google indexes each language and serves the right one.
    let hreflang = "";
    const pl = pathLang(url.pathname);
    if (!L.shared && pl) {
      const other = counterpart(url.pathname, pl);
      if (other) {
        const self = url.pathname.replace(/index\.html$/, "");
        const enP = (pl === "en" ? self : other).replace("/?lang=en", "/"), esP = pl === "es" ? self : other;
        hreflang = `<link rel="alternate" hreflang="es" href="https://ocoabay.com${esP}"><link rel="alternate" hreflang="en" href="https://ocoabay.com${enP}"><link rel="alternate" hreflang="x-default" href="https://ocoabay.com${enP}">`;
      }
    }
    let hasHreflang = false;   // blog + photo-session pages already print their own
    let kr = new HTMLRewriter()
      .on("link[hreflang]", { element() { hasHreflang = true; } })
      .on("head", { element(e) {
        e.append(ORG_BRAND_LD, { html: true });
        if (hreflang) e.onEndTag((end) => { if (!hasHreflang) end.before(hreflang, { html: true }); });
      } })
      .on('[data-elementor-type="footer"] .elementor-widget-container, [data-elementor-type="footer"] p', { text(t) {
        if (!footDone && t.text.includes("© Copyright Ocoabay")) { footDone = true; t.replace(t.text.replace("© Copyright Ocoabay", "© Copyright Ocoabay" + kibayFooter(L.lang)), { html: true }); }
      } });
    if (KIBAY_PAGES.includes(url.pathname.replace(/index\.html$/, ""))) {
      kr = kr.on('[data-elementor-type="footer"]', { element(e) { e.before(kibaySection(L.lang), { html: true }); } });
    }
    res = kr.transform(res);
    res = applyLanguage(res, url, L);
    if (L.remember) {
      const h = new Headers(res.headers);
      h.append("Set-Cookie", `${LANG_COOKIE}=${L.lang}; Path=/; Max-Age=31536000; SameSite=Lax`);
      res = new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
    }
  }
  return res;
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (url.pathname === "/") {
    const cookie = request.headers.get("Cookie") || "";
    // Spanish chosen earlier: the bare domain opens the Spanish home (the flag to English carries ?lang=en).
    if (!url.searchParams.get("lang") && cookieLang(request) === "es") {
      return new Response(null, { status: 302, headers: { Location: "/inicio/" + url.search, "Cache-Control": "private, no-store", Vary: "Cookie" } });
    }
    const alreadyDecided = new RegExp(`(^|;\\s*)${GEO_COOKIE}=1(;|$)`).test(cookie);
    // Search engines and link-preview bots always get the English home at "/" (never a geo redirect),
    // so Google can index both homes: "/" (EN) and "/inicio/" (ES).
    const isBot = /bot|crawl|spider|slurp|facebookexternalhit|bingpreview|lighthouse|google-inspectiontool|whatsapp/i.test(request.headers.get("User-Agent") || "");
    if (!alreadyDecided && !isBot) {
      const country = (request.cf && request.cf.country) || "";
      // This decision is per-visitor (country + cookie) and must never be shared across visitors
      // by an edge/shared cache — explicitly non-cacheable regardless of any zone-level cache rules.
      const setCookie = `${GEO_COOKIE}=1; Path=/; Max-Age=31536000; SameSite=Lax`;
      if (!ENGLISH_COUNTRIES.has(country)) {
        // Preserve the query string (e.g. the "continue in chat" email links carry chat/ref/name/
        // email params) — a bare "/inicio/" would silently drop them for any first-time visitor.
        return new Response(null, { status: 302, headers: { Location: "/inicio/" + url.search, "Set-Cookie": setCookie, "Cache-Control": "private, no-store", Vary: "Cookie" } });
      }
      const res = await finalize(context, url);
      const headers = new Headers(res.headers);
      headers.append("Set-Cookie", setCookie);
      headers.set("Cache-Control", "private, no-store");
      headers.set("Vary", "Cookie");
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    }
  }

  return finalize(context, url);
}
