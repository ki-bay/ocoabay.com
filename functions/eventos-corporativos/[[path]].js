// Spanish corporate events landing: /eventos-corporativos/ (see functions/_lib/corporate-gifts.js).
import { corporateEvents } from "../_lib/corporate-gifts.js";

export const onRequestGet = (context) => corporateEvents(context, "es");
