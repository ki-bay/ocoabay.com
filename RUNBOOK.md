# OcoaBay — Operations Runbook

One page for whoever is on duty. If you only read one document, read this one.
Last updated 2026-09-13.

## What runs where

| Piece | Where | Notes |
|---|---|---|
| Website + API + AI chat + WhatsApp/Instagram + crons | Cloudflare Worker `ocoabay` | Custom domain `test.ocoabay.com` (staging). `ocoabay.com` is still WordPress. |
| Database | Neon Postgres | Connection string = `DATABASE_URL` secret. |
| Payments | Stripe | Webhook `POST /api/stripe-webhook`. |
| Email (outbound) | Brevo | `BREVO_API_KEY`, `EMAIL_FROM`, `CS_EMAIL`. |
| AI | Anthropic (Claude Haiku 4.5) + Workers AI (Whisper for IG voice notes) | `ANTHROPIC_API_KEY`. |
| Odoo (invoices, attendance) | cellin.goodoo.com.do | `ODOO_*` secrets. Invoices are created as **drafts** (`ODOO_POST_INVOICES` unset). |
| Cloudflare account | "Info@kibay.com.do's Account" | `wrangler` picks the token up from `.env.local` when run inside this folder. |

The old separate `ocoabay-cron` Worker is **retired** (triggers removed 2026-09-13). All jobs now run
inside `ocoabay` via `worker/index.js`. Do not re-enable both.

## Is it alive? (check this first)

```bash
curl -s https://test.ocoabay.com/api/health
```
`200` + `"ok": true` = everything fine. `503` lists `problems` in plain English: which cron job last
failed or is late, FX rate age, booking-slot horizon, database.

Point an external monitor at that URL every 5 minutes (UptimeRobot free tier is enough) and have it
alert your phone on non-200. That is the dead-man switch for the whole automation.

Second signal: the daily **ops report** email (06:30 UTC = 02:30 DR) to `CS_EMAIL`. "All clear" or a
list of items to review, including any cron job that failed in the last 24 h. No email = something is wrong.

## Scheduled jobs

| Cron (UTC) | Jobs |
|---|---|
| every 15 min | holds-sweeper, attendance-replay |
| :05 and :35 | cs-digest (emails finished chat transcripts, 25 per run) |
| hourly | reminders, abandoned (cart), odoo-sync |
| 06:30 daily | generate-slots, fx-update, balance-due, ops-report |

Every run is logged in the `cron_runs` table (job, time, ok, status, detail). `/api/health` reads it.
Mapping lives in `functions/_lib/cron-runs.js`; triggers in `wrangler.worker.toml`.

Run a job by hand (same thing the scheduler does):
```bash
curl -s -X POST -H "Authorization: Bearer $ADMIN_TOKEN" https://test.ocoabay.com/api/cron/fx-update
```

## Deploy

```bash
npm run deploy:worker          # builds functions/ -> dist-worker, wraps with worker/index.js, deploys
python3 test/e2e.py https://test.ocoabay.com   # must be 19/19 after every deploy
```
Never use `npm run deploy` (old Pages path; its functions do not run on this account).
Local: `npm run dev:worker` then `curl http://localhost:8788/api/health`.
To fire a schedule locally: add `--test-scheduled` to wrangler dev and
`curl "http://localhost:8788/__scheduled?cron=*/15+*+*+*+*"`.

Config gotcha: in `wrangler.worker.toml`, `run_worker_first` must sit **directly under `[assets]`**.
Any other `[table]` placed between them silently disables it and the chat widget disappears site-wide.

## Secrets

`wrangler secret put NAME --config wrangler.worker.toml` (run from this folder). Names are listed in
`.env.example`. Values live only in Cloudflare and in the gitignored `.env.local` / `.dev.vars`.
Never paste values into chat, commits or docs.

## When something breaks

| Symptom | Do |
|---|---|
| `/api/health` 503 "cron X: last run failed" | `npx wrangler tail --config wrangler.worker.toml`, look for `[cron] X FAIL`. Fix, redeploy, or run the job by hand. |
| health says "no run recorded yet" for all jobs > 20 min after deploy | Triggers missing. `npx wrangler deploy` output must list 4 `schedule:` lines. Check account cron quota (5 total on free plan). |
| Chat widget missing on pages | `curl -sI https://test.ocoabay.com/wine/` must show `cache-control: no-store`. If not, the Worker is not running for HTML: check `run_worker_first` placement, redeploy. |
| WhatsApp/Instagram not replying | Meta webhook verify: `GET /api/channels/whatsapp?hub.mode=subscribe&hub.verify_token=…` must echo the challenge. Check `META_APP_SECRET`, `WHATSAPP_TOKEN`, `INSTAGRAM_TOKEN`, `PAGE_ID`. `wrangler tail` shows `IG send failed` lines. |
| No confirmation emails | `BREVO_API_KEY` set? `wrangler tail` shows `[email:skipped no BREVO_API_KEY]` if not. |
| Payments not confirming | Stripe dashboard → webhook must point at the current domain and be receiving `payment_intent.succeeded`. `STRIPE_WEBHOOK_SECRET` must match that endpoint. |
| Site down entirely | Cloudflare dashboard → Workers → `ocoabay` → Deployments → roll back to previous version. Static site + DB are untouched by rollbacks. |

## Rollback to WordPress

`ocoabay.com` DNS still points at WordPress, so until cutover there is nothing to roll back. After
cutover: repoint the apex/www records back to the WordPress host (kept from the CUTOVER.md pre-flight).

## Go-live checklist (when the owner approves cutover)

1. Set `PUBLIC_URL=https://ocoabay.com`; move Stripe secrets to live keys; recreate the Stripe webhook at `https://ocoabay.com/api/stripe-webhook`.
2. Add `ocoabay.com` + `www` as custom domains of the `ocoabay` Worker (`[[routes]]` in `wrangler.worker.toml`).
3. Sweep for `test.ocoabay.com` in code, secrets and Meta webhook URLs.
4. Run `test/e2e.py https://ocoabay.com` → 19/19, `/api/health` → 200.
5. Update the uptime monitor URL. Submit sitemap in Search Console.
