// Sister-site linking with kibay.com.do (KiBay = OcoaBay's sparkling/wine brand, sold on its own store).
// OcoaBay is the place (vineyard, tours, Club House); KiBay is the wine brand. Links are followed, descriptive,
// in the visitor's language, and kept few: one footer line site-wide + a section on the wine/KiBay pages.
export const KIBAY = "https://kibay.com.do/";

export function kibayFooter(lang) {
  return lang === "es"
    ? ` · <a href="${KIBAY}" rel="noopener" class="ocoa-kibay-foot">KiBay, el espumante de OcoaBay</a>`
    : ` · <a href="${KIBAY}" rel="noopener" class="ocoa-kibay-foot">KiBay, OcoaBay's sparkling wine</a>`;
}

export function kibaySection(lang) {
  const es = lang === "es";
  return `<section class="ocoa-kibay" aria-labelledby="ocoa-kibay-h">
  <div class="ocoa-kibay-in">
    <p class="ocoa-kibay-eyebrow">${es ? "Nuestra marca" : "Our brand"}</p>
    <h2 id="ocoa-kibay-h">${es ? "KiBay, nuestro espumante" : "KiBay, our sparkling wine"}</h2>
    <p>${es
      ? "KiBay es el espumante y vino tropical que elaboramos en OcoaBay, Bahía de Ocoa, con mango y chinola del valle. Descubre la historia de la marca y compra KiBay en su tienda oficial."
      : "KiBay is the sparkling and tropical wine we make at OcoaBay, Bahía de Ocoa, from local mango and passion fruit. Discover the brand story and shop KiBay at its official store."}</p>
    <p class="ocoa-kibay-links">
      <a href="${KIBAY}kibay-sparkling" rel="noopener">${es ? "Conoce KiBay Espumante" : "Discover KiBay Sparkling"}</a>
      <a href="${KIBAY}shop" rel="noopener">${es ? "Tienda oficial KiBay" : "KiBay official store"}</a>
    </p>
  </div>
</section>`;
}

export function kibayBlogNote(lang) {
  return lang === "es"
    ? `<p class="ob-kibay">Conoce más sobre <a href="${KIBAY}" rel="noopener">KiBay, el espumante caribeño de OcoaBay</a>.</p>`
    : `<p class="ob-kibay">Learn more about <a href="${KIBAY}" rel="noopener">KiBay, OcoaBay's Caribbean sparkling wine</a>.</p>`;
}

// Merges into the existing Yoast graph node https://ocoabay.com/#organization (same @id).
export const ORG_BRAND_LD = `<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://ocoabay.com/#organization",
  name: "OcoaBay",
  url: "https://ocoabay.com/",
  brand: { "@type": "Brand", "@id": "https://kibay.com.do/#brand", name: "KiBay", url: KIBAY },
})}</script>`;
