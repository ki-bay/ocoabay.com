// /blog-sitemap.xml — published articles (ES + EN, with hreflang pairs). Listed in sitemap_index.xml.
import { blogSitemap } from "./_lib/blog.js";

export const onRequestGet = ({ env }) => blogSitemap(env);
