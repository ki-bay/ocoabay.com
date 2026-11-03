// Posting carousels to OcoaBay's own Instagram (@ocoabayrd) and Facebook Page (OcoaBay).
// Images are public JPEGs on ocoabay.com (/social/...), pre-rendered at 1080×1350.
//
// Token: META_PUBLISH_TOKEN (system user token with instagram_content_publish + pages_manage_posts),
// else IG_PUBLISH_TOKEN (system user token verified with instagram_content_publish), else INSTAGRAM_TOKEN.
// Facebook needs pages_manage_posts — without META_PUBLISH_TOKEN the Facebook step is skipped and
// recorded, Instagram still posts.
const G = "https://graph.facebook.com/v21.0";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function graph(path, params, method = "POST") {
  const body = new URLSearchParams(params);
  const r = method === "GET"
    ? await fetch(`${G}/${path}?${body}`)
    : await fetch(`${G}/${path}`, { method, body });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(`${path.split("?")[0]}: ${(d.error && d.error.message) || r.status}`);
  return d;
}

// Instagram containers are processed asynchronously; publish only once status_code is FINISHED.
async function waitFinished(id, token) {
  for (let i = 0; i < 15; i++) {
    const d = await graph(id, { fields: "status_code,status", access_token: token }, "GET");
    if (d.status_code === "FINISHED") return;
    if (d.status_code === "ERROR" || d.status_code === "EXPIRED") throw new Error(`container ${id}: ${d.status || d.status_code}`);
    await sleep(2000);
  }
  throw new Error(`container ${id}: not ready after 30 s`);
}

export async function publishInstagram(env, { slides, caption }) {
  const token = env.META_PUBLISH_TOKEN || env.IG_PUBLISH_TOKEN || env.INSTAGRAM_TOKEN;
  const ig = env.IG_ACCOUNT_ID;
  if (!token || !ig) throw new Error("Instagram: token or IG_ACCOUNT_ID missing");
  const children = [];
  for (const url of slides) {
    const c = await graph(`${ig}/media`, { image_url: url, is_carousel_item: "true", access_token: token });
    children.push(c.id);
  }
  for (const id of children) await waitFinished(id, token);
  const carousel = await graph(`${ig}/media`, { media_type: "CAROUSEL", children: children.join(","), caption, access_token: token });
  await waitFinished(carousel.id, token);
  const pub = await graph(`${ig}/media_publish`, { creation_id: carousel.id, access_token: token });
  let permalink = null;
  try { permalink = (await graph(pub.id, { fields: "permalink", access_token: token }, "GET")).permalink; } catch (_) {}
  return { id: pub.id, permalink };
}

export async function publishFacebook(env, { slides, text }) {
  if (!env.META_PUBLISH_TOKEN) return { skipped: "Facebook: waiting for a token with pages_manage_posts (META_PUBLISH_TOKEN)" };
  const page = env.PAGE_ID;
  const { access_token: pageToken } = await graph(page, { fields: "access_token", access_token: env.META_PUBLISH_TOKEN }, "GET");
  if (!pageToken) throw new Error("Facebook: no Page access token (is the Page assigned to the system user?)");
  const media = [];
  for (const url of slides) {
    const p = await graph(`${page}/photos`, { url, published: "false", access_token: pageToken });
    media.push({ media_fbid: p.id });
  }
  const params = { message: text, access_token: pageToken };
  media.forEach((m, i) => { params[`attached_media[${i}]`] = JSON.stringify(m); });
  const post = await graph(`${page}/feed`, params);
  let permalink = null;
  try { permalink = (await graph(post.id, { fields: "permalink_url", access_token: pageToken }, "GET")).permalink_url; } catch (_) {}
  return { id: post.id, permalink };
}
