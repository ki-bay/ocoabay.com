// English corporate events landing: /en/corporate-events/ (see functions/_lib/corporate-gifts.js).
import { corporateEvents } from "../../_lib/corporate-gifts.js";

export const onRequestGet = (context) => corporateEvents(context, "en");
