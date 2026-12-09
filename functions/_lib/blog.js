// Blog pages, rendered server-side inside the site's own Elementor shell so they share the real
// header, menu and footer:  ES /blog/ + /blog/<slug>/  ·  EN /en/blog/ + /en/blog/<slug>/
// The shell is an existing static page of the same language (its "wp-page" content block is
// replaced); title, meta, canonical, Open Graph, hreflang and schema are rewritten per article.
// Drafts can be previewed with ?preview=<previewToken(slug)> (admin-only HMAC, noindex).
import { kibayBlogNote } from "./kibay-links.js";
import { neon } from "@neondatabase/serverless";

const SITE = "https://ocoabay.com";
const L = {
  es: {
    base: "/blog/", shell: "/sostenibilidad/", flagHref: "/", htmlLang: "es-DO", ogLocale: "es_DO", dateLocale: "es-DO",
    listTitle: "Blog OcoaBay | Vino, viñedo y escapadas en la Bahía de Ocoa",
    listDesc: "Historias del viñedo, la vendimia, nuestros vinos KiBay y OcoaBay, y planes de fin de semana a 1.5 h de Santo Domingo.",
    eyebrow: "Blog", heading: "Historias del viñedo",
    lede: "Vendimia, vinos tropicales, el Club House y escapadas de fin de semana frente a la Bahía de Ocoa.",
    empty: "Muy pronto publicaremos nuestras primeras historias.",
    read: "Leer artículo", back: "Todos los artículos", more: "Sigue leyendo", other: "Read in English",
    ctaTitle: "Ven a conocer OcoaBay", ctaText: "Tour entre las viñas, cata de nuestros vinos y un día en el Club House, a solo 1.5 h de Santo Domingo.",
    ctaBtn: "Reserva tu visita", ctaHref: "/reservacion/",
  },
  en: {
    base: "/en/blog/", shell: "/sustainability/", flagHref: "/inicio/", htmlLang: "en-US", ogLocale: "en_US", dateLocale: "en-US",
    listTitle: "OcoaBay Blog | Wine, vineyard and getaways on Ocoa Bay",
    listDesc: "Stories from the vineyard, the harvest, our KiBay and OcoaBay wines, and weekend plans 90 minutes from Santo Domingo.",
    eyebrow: "Blog", heading: "Stories from the vineyard",
    lede: "Harvest, tropical wines, the Club House and weekend getaways on the Bay of Ocoa.",
    empty: "Our first stories are coming soon.",
    read: "Read article", back: "All articles", more: "Keep reading", other: "Leer en español",
    ctaTitle: "Come and visit OcoaBay", ctaText: "A tour through the vines, a tasting of our wines and a day at the Club House, just 90 minutes from Santo Domingo.",
    ctaBtn: "Book your visit", ctaHref: "/reservation/",
  },
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const abs = (u) => (!u ? "" : /^https?:/.test(u) ? u : SITE + u);
const fmtDate = (d, lang) => new Intl.DateTimeFormat(L[lang].dateLocale, { day: "numeric", month: "long", year: "numeric", timeZone: "America/Santo_Domingo" }).format(new Date(d));

async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
export const previewToken = (env, slug) => hmacHex(env.ADMIN_TOKEN || "", "blog-preview:" + slug);

const published = (p) => p.status === "published" && p.published_at && new Date(p.published_at) <= new Date();

// Rewrites the language shell page around `content`.
export async function renderShell(context, lang, { title, description, canonical, image, ogType, alternates, schema, content, noindex, css = "/assets/blog.css" }) {
  const shell = await context.env.ASSETS.fetch(new URL(L[lang].shell, context.request.url));
  const set = (attr, val) => ({ element(e) { e.setAttribute(attr, val); } });
  const headExtra =
    `<link rel="stylesheet" href="${css}">` +
    Object.entries(alternates || {}).map(([l, href]) => `<link rel="alternate" hreflang="${l === "es" ? "es" : "en"}" href="${esc(SITE + href)}">`).join("") +
    (alternates && alternates.es ? `<link rel="alternate" hreflang="x-default" href="${esc(SITE + alternates.es)}">` : "") +
    (noindex ? '<meta name="robots" content="noindex, nofollow">' : "");
  // The shell's asset links are relative to its own one-level path ("../wp-content/…"); blog pages
  // live one or two levels deep, so make them root-relative.
  const rootRel = (attr) => ({ element(e) { const v = e.getAttribute(attr); if (v) e.setAttribute(attr, v.replace(/(^|,\s*)\.\.\//g, "$1/")); } });
  const res = new HTMLRewriter()
    .on('[href^="../"]', rootRel("href"))
    .on('[src^="../"]', rootRel("src"))
    .on('[srcset*="../"]', rootRel("srcset"))
    .on("html", set("lang", L[lang].htmlLang))
    .on("title", { element(e) { e.setInnerContent(title); } })
    .on('meta[name="description"]', set("content", description))
    .on('meta[property="og:title"]', set("content", title))
    .on('meta[property="og:description"]', set("content", description))
    .on('meta[property="og:url"]', set("content", canonical))
    .on('meta[property="og:locale"]', set("content", L[lang].ogLocale))
    .on('meta[property="og:type"]', set("content", ogType))
    .on('meta[property="og:image"]', { element(e) { if (image) e.setAttribute("content", abs(image)); } })
    .on('meta[property^="article:"], meta[name^="twitter:label"], meta[name^="twitter:data"]', { element(e) { e.remove(); } })
    .on('link[rel="canonical"]', set("href", canonical))
    .on('link[type="application/json+oembed"], link[type="text/xml+oembed"], link[type="application/json"][rel="alternate"]', { element(e) { e.remove(); } })
    .on("script.yoast-schema-graph", { element(e) { e.setInnerContent(JSON.stringify(schema).replace(/</g, "\\u003c"), { html: true }); } })
    .on("head", { element(e) { e.append(headExtra, { html: true }); } })
    // The header's language flag (the shell's only link to the other-language home) -> this page's translation.
    .on(`a[href="${L[lang].flagHref}"]`, { element(e) { const other = alternates && alternates[lang === "es" ? "en" : "es"]; if (other) e.setAttribute("href", other); } })
    .on('[aria-current="page"]', { element(e) { e.removeAttribute("aria-current"); } })
    .on('div[data-elementor-type="wp-page"]', { element(e) { e.setInnerContent(content, { html: true }); } })
    .transform(shell);
  const headers = new Headers(res.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(res.body, { status: 200, headers });
}

function card(p, lang) {
  return `<a class="ob-card" href="${L[lang].base}${esc(p.slug)}/">` +
    (p.hero_image ? `<span class="ob-card-img"><img src="${esc(p.hero_image)}" alt="" loading="lazy" width="640" height="480"></span>` : "") +
    `<span class="ob-card-body"><time datetime="${new Date(p.published_at).toISOString()}">${esc(fmtDate(p.published_at, lang))}</time>` +
    `<strong>${esc(p.title)}</strong><span>${esc(p.excerpt || "")}</span><em>${L[lang].read} →</em></span></a>`;
}

function cta(lang) {
  const t = L[lang];
  return `<aside class="ob-cta"><h2>${t.ctaTitle}</h2><p>${t.ctaText}</p><a class="ob-btn" href="${t.ctaHref}">${t.ctaBtn} →</a></aside>`;
}

export async function blogList(context, lang) {
  const sql = neon(context.env.DATABASE_URL);
  const t = L[lang];
  const posts = await sql`select p.id, p.status, p.published_at, p.hero_image, t.slug, t.title, t.excerpt
    from blog_posts p join blog_translations t on t.post_id = p.id and t.lang = ${lang}
    where p.status = 'published' and p.published_at <= now() order by p.published_at desc limit 60`;
  const content = `<main class="ob-blog" id="content"><header class="ob-blog-head"><p class="ob-eyebrow">${t.eyebrow}</p>` +
    `<h1>${t.heading}</h1><p class="ob-lede">${t.lede}</p>` +
    `<p class="ob-lang"><a href="${L[lang === "es" ? "en" : "es"].base}" hreflang="${lang === "es" ? "en" : "es"}">${t.other}</a></p></header>` +
    (posts.length ? `<div class="ob-grid">${posts.map((p) => card(p, lang)).join("")}</div>` : `<p class="ob-empty">${t.empty}</p>`) +
    cta(lang) + `</main>`;
  const canonical = SITE + t.base;
  return renderShell(context, lang, {
    title: t.listTitle, description: t.listDesc, canonical, image: posts[0] && posts[0].hero_image, ogType: "website",
    alternates: { es: L.es.base, en: L.en.base },
    schema: { "@context": "https://schema.org", "@type": "Blog", name: t.listTitle, url: canonical, inLanguage: t.htmlLang,
      publisher: { "@type": "Organization", name: "OcoaBay", url: SITE },
      blogPost: posts.slice(0, 20).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: canonical + p.slug + "/", datePublished: new Date(p.published_at).toISOString() })) },
    content,
  });
}

export async function blogArticle(context, lang, slug) {
  const env = context.env;
  const sql = neon(env.DATABASE_URL);
  const t = L[lang];
  const [a] = await sql`select p.*, tr.slug, tr.title, tr.excerpt, tr.body_html, tr.meta_title, tr.meta_description
    from blog_translations tr join blog_posts p on p.id = tr.post_id where tr.lang = ${lang} and tr.slug = ${slug} limit 1`;
  const preview = new URL(context.request.url).searchParams.get("preview");
  const isPreview = !!(a && preview && preview === (await previewToken(env, slug)));
  if (!a || (!published(a) && !isPreview)) return null;

  const otherLang = lang === "es" ? "en" : "es";
  const [o] = await sql`select slug from blog_translations where post_id = ${a.id} and lang = ${otherLang}`;
  const alternates = { [lang]: t.base + a.slug + "/" };
  if (o) alternates[otherLang] = L[otherLang].base + o.slug + "/";
  const related = await sql`select p.published_at, p.hero_image, tr.slug, tr.title, tr.excerpt
    from blog_posts p join blog_translations tr on tr.post_id = p.id and tr.lang = ${lang}
    where p.status = 'published' and p.published_at <= now() and p.id <> ${a.id} order by p.published_at desc limit 3`;

  const when = a.published_at || a.publish_at || a.created_at;
  const canonical = SITE + t.base + a.slug + "/";
  const imgs = (a.images || []).map((i) => `<figure><img src="${esc(i.url)}" alt="${esc(i["alt_" + lang] || "")}" loading="lazy"></figure>`).join("");
  const content = `<main class="ob-blog" id="content"><article class="ob-article">` +
    `<nav class="ob-crumbs" aria-label="Breadcrumb"><a href="${t.base}">${t.eyebrow}</a></nav>` +
    (isPreview && !published(a) ? `<p class="ob-preview">PREVIEW · ${esc(a.status)} — not public yet</p>` : "") +
    `<header><time class="ob-eyebrow" datetime="${new Date(when).toISOString()}">${esc(fmtDate(when, lang))}</time>` +
    `<h1>${esc(a.title)}</h1>${a.excerpt ? `<p class="ob-lede">${esc(a.excerpt)}</p>` : ""}</header>` +
    (a.hero_image ? `<figure class="ob-hero"><img src="${esc(a.hero_image)}" alt="${esc(a.title)}" width="1600" height="1000"></figure>` : "") +
    `<div class="ob-body">${a.body_html}${/kibay/i.test(a.body_html || "") ? kibayBlogNote(lang) : ""}</div>${imgs ? `<div class="ob-gallery">${imgs}</div>` : ""}` +
    cta(lang) +
    (o ? `<p class="ob-lang"><a href="${L[otherLang].base}${esc(o.slug)}/" hreflang="${otherLang}">${t.other}</a></p>` : "") +
    `</article>` +
    (related.length ? `<section class="ob-related"><h2>${t.more}</h2><div class="ob-grid">${related.map((p) => card(p, lang)).join("")}</div>` +
      `<p><a href="${t.base}">${t.back} →</a></p></section>` : "") +
    `</main>`;
  const description = a.meta_description || a.excerpt || t.listDesc;
  return renderShell(context, lang, {
    title: a.meta_title || `${a.title} | OcoaBay`, description, canonical, image: a.hero_image, ogType: "article", alternates, noindex: !published(a),
    schema: { "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description, inLanguage: t.htmlLang,
      image: a.hero_image ? [abs(a.hero_image)] : undefined, datePublished: new Date(when).toISOString(), dateModified: new Date(a.updated_at).toISOString(),
      mainEntityOfPage: canonical, author: { "@type": "Organization", name: "OcoaBay" },
      publisher: { "@type": "Organization", name: "OcoaBay", url: SITE } },
    content,
  });
}

export async function blogSitemap(env) {
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`select p.id, p.updated_at, t.lang, t.slug from blog_posts p join blog_translations t on t.post_id = p.id
    where p.status = 'published' and p.published_at <= now() order by p.published_at desc`;
  const byPost = {};
  rows.forEach((r) => { (byPost[r.id] = byPost[r.id] || { updated: r.updated_at, langs: {} }).langs[r.lang] = L[r.lang].base + r.slug + "/"; });
  const alt = (langs) => Object.entries(langs).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${u}"/>`).join("");
  const urls = [`<url><loc>${SITE}/blog/</loc>${alt({ es: "/blog/", en: "/en/blog/" })}</url>`, `<url><loc>${SITE}/en/blog/</loc>${alt({ es: "/blog/", en: "/en/blog/" })}</url>`];
  [{ es: "/regalos-corporativos/", en: "/en/corporate-gifts/" }, { es: "/eventos-corporativos/", en: "/en/corporate-events/" }, { es: "/sesiones-de-fotos/", en: "/en/photo-sessions/" }]
    .forEach((pair) => Object.values(pair).forEach((u) => urls.push(`<url><loc>${SITE}${u}</loc>${alt(pair)}</url>`)));
  Object.values(byPost).forEach((p) => Object.values(p.langs).forEach((u) =>
    urls.push(`<url><loc>${SITE}${u}</loc><lastmod>${new Date(p.updated).toISOString()}</lastmod>${alt(p.langs)}</url>`)));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}

// Route helper: "" -> list, "<slug>" -> article, anything deeper -> 404.
export async function blogRoute(context, lang) {
  const parts = [].concat(context.params.path || []).filter(Boolean);
  if (parts.length === 0) return blogList(context, lang);
  if (parts.length === 1) {
    const res = await blogArticle(context, lang, parts[0].toLowerCase());
    if (res) return res;
  }
  return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
