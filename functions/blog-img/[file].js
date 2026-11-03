// /blog-img/<driveFileId>.jpg[?w=800..2000] — photos from the public OcoaBay social/blog Google Drive
// folder, served as resized JPEG from ocoabay.com (blog pages + Instagram need a public JPEG URL).
// Uses Drive's public thumbnail endpoint (no credentials; the folder is shared "anyone with the link")
// and caches the result at the edge for 30 days.
export async function onRequestGet(context) {
  const m = /^([\w-]{20,80})\.jpg$/.exec(context.params.file || "");
  if (!m) return new Response("Not found", { status: 404 });
  const url = new URL(context.request.url);
  const w = Math.min(2000, Math.max(400, parseInt(url.searchParams.get("w") || "1600", 10) || 1600));
  const cacheKey = new Request(`${url.origin}/blog-img/${m[1]}.jpg?w=${w}`);
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return hit;
  const r = await fetch(`https://drive.google.com/thumbnail?id=${m[1]}&sz=w${w}`, { headers: { "User-Agent": "Mozilla/5.0 (OcoaBay blog)" } });
  const type = r.headers.get("content-type") || "";
  if (!r.ok || !type.startsWith("image/")) return new Response("Image unavailable", { status: 502 });
  const res = new Response(r.body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=2592000, immutable" } });
  context.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}
