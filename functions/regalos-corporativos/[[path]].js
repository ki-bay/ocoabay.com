// Spanish corporate gifts landing: /regalos-corporativos/ (see functions/_lib/corporate-gifts.js).
import { corporateGifts } from "../_lib/corporate-gifts.js";

export const onRequestGet = (context) => corporateGifts(context, "es");
