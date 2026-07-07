#!/usr/bin/env python3
"""OcoaBay end-to-end QA — run against any base URL (Worker, staging domain, or prod).
Usage:  python3 test/e2e.py https://ocoabay.sweet-math-09d2.workers.dev
ADMIN_TOKEN is read from .dev.vars. Read-only + self-cleaning (holds auto-expire; no charges)."""
import sys, re, json, urllib.request, urllib.error

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8801").rstrip("/")
def dev_var(name):
    try:
        for l in open(".dev.vars"):
            if l.split("=", 1)[0].strip() == name:
                return l.split("=", 1)[1].strip().strip('"').strip("'")
    except FileNotFoundError: return ""
    return ""
TOKEN = dev_var("ADMIN_TOKEN")
P = F = 0
def check(n, c, x=""):
    global P, F; ok = bool(c)
    print(("  PASS " if ok else "  FAIL ") + n + ("" if ok else "  <<< " + str(x)[:140]))
    P += 1 if ok else 0; F += 0 if ok else 1
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
def req(p, m="GET", d=None, tok=False, raw=False):
    h = {"Content-Type": "application/json", "User-Agent": UA}
    if tok: h["Authorization"] = "Bearer " + TOKEN
    b = json.dumps(d).encode() if d is not None else None
    r = urllib.request.Request(BASE + p, method=m, headers=h, data=b)
    try:
        x = urllib.request.urlopen(r, timeout=30); body = x.read()
        return x.status, (body if raw else json.loads(body or b"{}"))
    except urllib.error.HTTPError as e:
        body = e.read()
        try: return e.code, json.loads(body)
        except Exception: return e.code, body

print(f"== OcoaBay e2e @ {BASE} ==")
s, d = req("/api/fx"); check("fx 200 + usd_dop", s == 200 and d.get("usd_dop", 0) > 0, d)
s, av = req("/api/booking/availability?service=wine-tour"); check("wine-tour availability", s == 200 and len(av.get("slots", [])) > 0)
labels = {x["label"] for x in av.get("slots", [])}
check("wine-tour has 10:30 session", "10:30" in labels, labels)
s, d = req("/api/booking/availability?service=full-experience"); fl = {x["label"] for x in d.get("slots", [])}
check("full-experience 14:00 & 16:00 only (no 10:30)", "14:00" in fl and "16:00" in fl and "10:30" not in fl, fl)
s, d = req("/api/booking/availability?service=nope"); check("unknown service -> 404", s == 404)
s, d = req("/api/booking/quote", "POST", {"service": "wine-tour", "party_size": 2})
sub = d.get("subtotal_cents", 0)
check("ITBIS 18% separate", d.get("tax_cents") == round(sub * 0.18))
check("Propina 10% separate", d.get("service_charge_cents") == round(sub * 0.10))
check("total = sub + tax + propina", d.get("total_cents") == sub + d.get("tax_cents", 0) + d.get("service_charge_cents", 0))
if av.get("slots"):
    sid = av["slots"][0]["slot_id"]; cap = av["slots"][0]["remaining"]
    s, d = req("/api/booking/hold", "POST", {"slot_id": sid, "qty": 1}); check("hold 200 + hold_id", s == 200 and bool(d.get("hold_id")), d)
    s, d = req("/api/booking/hold", "POST", {"slot_id": sid, "qty": 999}); check("over-capacity -> 409", s == 409)
    s, d = req("/api/booking/hold", "POST", {}); check("missing slot_id -> 400", s == 400)
s, d = req("/api/products"); check("products 200", s == 200)
s, d = req("/api/admin?view=orders"); check("admin no token -> 401/403", s in (401, 403))
if TOKEN:
    s, d = req("/api/admin?view=orders", tok=True); check("admin with token -> 200", s == 200, d)
    s, d = req("/api/cron/holds-sweeper", tok=True); check("cron holds-sweeper (token) -> 200", s == 200, d)
s, d = req("/iclock/cdata?SN=TEST123", raw=True); check("iclock handshake -> 200", s == 200, s)
s, d = req("/", raw=True); check("home injects chat widget", b"chat.js" in d and b"chat.css" in d)
s, d = req("/admin/", raw=True); check("/admin NO chat injection", b"chat.js" not in d)
s, d = req("/assets/booking.js", raw=True); check("static asset served", s == 200)
print(f"\n==== {P} passed, {F} failed ====")
sys.exit(1 if F else 0)
