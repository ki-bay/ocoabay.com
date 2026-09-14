# OcoaBay — deploy as a Worker (NOT Pages)

> **⚠️ Partly outdated (2026-09-13).** Entry point is now `worker/index.js` (wraps `dist-worker/index.js`, adds `scheduled()` + `email()`); `cron-worker/` is retired; email is Brevo. Current operations guide: `RUNBOOK.md`; current status: `../MASTER-STATUS-2026-09-13.md`.


**Why:** On this Cloudflare account, **Pages Functions are never invoked on the live `*.pages.dev`** —
every `/api/*` falls through to static and the function worker is never reached (verified by
`wrangler pages deployment tail`: zero requests). So the booking/payment/cron/Odoo/iclock APIs do **not**
run when served via Pages. The fix is to deploy the exact same `functions/` as a **Cloudflare Worker with
Static Assets**. No code changes — the Pages Functions are compiled into a Worker bundle and reused as-is.

## Commands
```bash
npm run build:worker     # wrangler pages functions build --outdir=dist-worker
npm run dev:worker       # local: build + wrangler dev --config wrangler.worker.toml
npm run deploy:worker    # build + wrangler deploy --config wrangler.worker.toml
```

## Config — `wrangler.worker.toml`
- `main = "dist-worker/index.js"` (compiled from `functions/`)
- `[assets] directory="./public" binding="ASSETS"` — serves the 872 static files
- `run_worker_first = true` — so `_middleware.js` runs on **HTML too** (noindex on staging +
  injects `/assets/chat.css` + `/assets/chat.js` into pages, skipping `/admin`). Without this,
  Workers serve matching static files before the Worker and the injection/middleware never runs.

## Verified locally (✅)
`/api/fx` (live FX from Neon), `/api/booking/availability` (real data), `/` (200 HTML + chat widget
injected), `/admin/` (no chat injection — correct), `/assets/*` (static). The booking flow,
Stripe webhook, cron endpoints, Odoo sync and iclock receiver all route through the same handlers.

## Go-live secrets (set on the Worker, not the Pages project)
```bash
wrangler secret put DATABASE_URL   --config wrangler.worker.toml
wrangler secret put STRIPE_SECRET_KEY --config wrangler.worker.toml   # + STRIPE_WEBHOOK_SECRET
wrangler secret put RESEND_API_KEY --config wrangler.worker.toml
wrangler secret put ADMIN_TOKEN    --config wrangler.worker.toml      # shared with cron-worker
# + ANTHROPIC_API_KEY, ODOO_*, META_* as needed
```
Then point the custom domain (ocoabay.com) at this Worker (Workers route / custom domain) instead of
the Pages project. The separate `cron-worker/` is unchanged — it already calls these `/api/cron/*`
endpoints over HTTPS with `ADMIN_TOKEN`.

> The old Pages deploy (`npm run deploy`) stays in `package.json` for reference but must NOT be used
> for production — its functions won't run. Use `deploy:worker`.
