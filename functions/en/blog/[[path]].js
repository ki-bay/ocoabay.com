// English blog: /en/blog/ and /en/blog/<slug>/ (see functions/_lib/blog.js).
import { blogRoute } from "../../_lib/blog.js";

export const onRequestGet = (context) => blogRoute(context, "en");
