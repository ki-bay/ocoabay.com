// Spanish photo sessions landing: /sesiones-de-fotos/ (see functions/_lib/photo-sessions.js).
import { photoSessions } from "../_lib/photo-sessions.js";

export const onRequestGet = (context) => photoSessions(context, "es");
