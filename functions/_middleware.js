// Pages middleware:
//  (0) Geo-based language default for the homepage only, once per visitor — Spanish by default
//      (matches OcoaBay's home market), English only for confirmed English-speaking countries.
//      Cloudflare populates request.cf.country from the edge automatically, no external lookup
//      needed. A one-time cookie makes this a nudge, not a loop: once set, manual navigation
//      (e.g. clicking the language-flag links) is always respected, in either direction.
//  (1) Cutover guard — noindex while served from *.pages.dev (auto-lifts on the custom domain).
//  (2) Injects the chat widget (CSS+JS) into HTML pages, except /admin. Asset-only, no mirror edits.
const ENGLISH_COUNTRIES = new Set(["US", "CA", "GB", "AU", "NZ", "IE"]);
const GEO_COOKIE = "ocoa_geo_redirected";

async function finalize(context, url) {
  let res = await context.next();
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
      .on("head", { element(e) { e.append('<link rel="stylesheet" href="/assets/chat.css?v=4"><link rel="stylesheet" href="/assets/elementor-fallback.css">', { html: true }); } })
      .on("body", { element(e) { e.append('<script src="/assets/chat.js?v=4" defer></script><script src="/assets/elementor-fallback.js" defer></script>', { html: true }); } })
      .transform(res);
  }
  return res;
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (url.pathname === "/") {
    const cookie = request.headers.get("Cookie") || "";
    const alreadyDecided = new RegExp(`(^|;\\s*)${GEO_COOKIE}=1(;|$)`).test(cookie);
    if (!alreadyDecided) {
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
