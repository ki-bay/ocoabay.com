// English photo sessions landing: /en/photo-sessions/ (see functions/_lib/photo-sessions.js).
import { photoSessions } from "../../_lib/photo-sessions.js";

export const onRequestGet = (context) => photoSessions(context, "en");
