// ocoabay-monitor — tiny probe Worker used by the main "ocoabay" Worker's site-monitor job.
//
// Why a separate Worker: the main Worker serves ocoabay.com itself, and Cloudflare does not let a
// Worker fetch its own custom domain (always HTTP 522), so it can't check its own site. This Worker
// has no public URL and no cron; it is reached only through a service binding (env.MONITOR) and
// fetches the given URL like any external visitor would.
//   GET https://monitor/check?url=<https://...>  ->  { status, bytes, title, cfError, ms }
const ALLOWED = /^https:\/\/(www\.)?ocoabay\.com\//;

export default {
  async fetch(request) {
    const u = new URL(request.url);
    const target = u.searchParams.get("url") || "";
    if (!ALLOWED.test(target)) return Response.json({ error: "url not allowed" }, { status: 400 });
    const t0 = Date.now();
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(target, { redirect: "follow", signal: ctl.signal, headers: { "user-agent": "OcoaBay-SiteMonitor/1.0", "cache-control": "no-cache" } });
      const body = await r.text();
      const title = (body.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
      const cf = body.match(/error code: (\d{3,4})/i);
      return Response.json({
        status: r.status, bytes: body.length, title: title.slice(0, 160),
        cfError: cf ? cf[1] : /\|\s*Cloudflare$/i.test(title.trim()) ? title.trim() : null,
        mentionsOcoabay: /ocoabay/i.test(body), ms: Date.now() - t0,
      });
    } catch (e) {
      return Response.json({ status: 0, error: e.name === "AbortError" ? "timeout after 20 s" : e.message, ms: Date.now() - t0 });
    } finally { clearTimeout(timer); }
  },
};
