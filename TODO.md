# OcoaBay — TODO

Last updated: 2026-10-27. Status: **ocoabay.com is live on the new system** since 2026-10-19
(WordPress/WP Engine had been unreachable since 2026-07-30). Monitored by UptimeRobot.

Legend: 🔴 blocks revenue or risk · 🟡 important · ⚪ nice to have

---

## A. Your actions (only you can do these)

### 🔴 1. Meta App Review — re-record the screencast (Instagram bot for ALL customers)
**2026-11-02:** "Connect with Facebook" button added to admin → Conversations (the login + permission
screen Meta asked for). Before recording: Meta app → Facebook Login → Settings → Valid OAuth Redirect
URIs → `https://ocoabay.com/api/admin/meta-connect` ✅ done; Login configuration "OcoaBay Instagram
inbox" (2180684989151437) ✅ created; test login ✅ worked. **Next: record the video per
[APP-REVIEW-SUBMISSION.md](APP-REVIEW-SUBMISSION.md)** (script + all texts), send file to Claude for
captions, submit 4 permissions (drop `pages_messaging`).
Rejected 3× (last: 26 Sept submission). Reason every time: the video didn't show
"(1) asset selection, (2) a live **send action from your app**, (3) the message delivered in the native
client". The reviewer never DMed the bot — they judge the video only.
**Fix built (2026-10-22):** ocoabay.com/admin → Conversations now has a "Connected Meta accounts"
panel, an Instagram tab and a **Reply via Instagram → Send on Instagram** box.

Record (≈2 min, English UI, narrate):
1. ocoabay.com/admin → Conversations → point at **Connected Meta accounts**: "Connected to Page OcoaBay
   and Instagram @ocoabayrd via a system user token — server-to-server, no end-user login."
2. instagram.com (Incognito, logged in as **ocoabay.tester**) → DM @ocoabayrd:
   "Hi, what experiences do you have and what times?" → automatic reply arrives.
3. Admin → refresh → **Instagram** tab → **View** that conversation.
4. Type "Hi! This is Maria from OcoaBay, happy to help with your booking." → **Send on Instagram**
   → "✓ Delivered".
5. Back to Instagram → the message appears in the customer's DMs.

⚠️ Instagram only allows replies within **24 h** of the customer's last message — use a fresh
conversation, not an old one. Tell Claude when you start recording (it watches the logs).
Then: Claude writes the new submission texts → you upload video to all 5 permissions → submit.
Keep `ocoabay.tester` (password in Reviewer instructions) active until approved.

### 🔴 2. One real test payment
Payments on ocoabay.com were not tested after the cutover. Make one small real booking with a card,
confirm the confirmation email arrives, then refund it in Stripe. Only then advertise online booking.

### 🟡 3. Phone number decision
Website shows **+1 (849) 876-6563** (193 times). WhatsApp bot runs on **+1 (809) 866-1007**.
Decide: does 849 stay as the voice line, or should the site show 809 everywhere?

### 🟡 4. WhatsApp
- Add a **payment method** in WhatsApp Manager (Meta keeps the number in limited mode without it).
- Display name "OcoaBay" review was pending — check status in WhatsApp Manager.

### 🟡 5. UptimeRobot — confirm alerts work
- `info@babulashots.pl` must click UptimeRobot's confirmation email.
- Both contacts ticked on both monitors (ocoabay.com/inicio/ and www.ocoabay.com/inicio/).
- Optional test: set a nonsense keyword → expect a "Down" email → set back to `OcoaBay`.

### 🔴 5b. Daily Instagram/Facebook posts — approve, and add the Facebook token
Live since 2026-11-03: 89 daily carousels (5 Nov 2026 → 1 Feb 2027) + weekly blog (Thursdays).
- **Approve** each week: Friday 10:00 email to info@babulashots.pl → "Aprobar esta semana", or
  ocoabay.com/admin → **Social**. Not approved before its time = not posted. First batch (5–8 Nov,
  incl. the first blog article) emailed 2026-11-03.
- ✅ Facebook token done 2026-11-03 (META_PUBLISH_TOKEN, system user, never expires, incl.
  pages_manage_posts — "Manage Pages" use case added to the app). Posts go to Page **OcoaBay**
  (ID 103351792436123). Open question: is facebook.com/ocoabaywines that Page or "OcoaWines"?
- Plan: [BLOG-SOCIAL-AUTOMATION.md](BLOG-SOCIAL-AUTOMATION.md) §10 · calendar: [docs/social-schedule.csv](docs/social-schedule.csv).

### ⚪ 6. WP Engine (only if you want the old WordPress data)
Old WooCommerce orders/form submissions stay inside WP Engine. Nobody has the login. If needed:
search mailboxes for emails from wpengine.com, or ask WP Engine support with proof of domain
ownership. Does not block anything.

### ⚪ 7. Google reviews number — babulashotsrd.com (separate project)
Tell Claude the real Google review count, or enable **Places API (New)** on GCP project 762706801366
so the badge updates itself.

---

## B. Claude's actions (ready — waiting for your "go")

### 🔴 8. Commit all work since 13 Sept
~85 files live on ocoabay.com but not committed (WhatsApp fixes, page cleanup, hero slideshow fix,
video pop-up, domain switch, admin reply panel). Say **"commit"**.

### 🟡 9. Redirects for old WordPress addresses
187 old URLs return 404. ~30 matter (old Google results/links): `/en/…`, `/politica-de-privacidad/`,
`/nosotros/`, `/sobre-ocoabay/`, `/como-llegar/`, `/restaurante/`, `/casa-club/`, `/bienes-raices/`,
`/eventos/`, `/tienda/`, `/productos/`, `/carrito/`, `/mi-cuenta/`, `/club-del-vino/`,
`/condiciones-de-reserva/`, `/producto/…`, `/vino/…`. ~1 hour.

### 🟡 10. Submission texts for App Review
Rewrite the 5 permission texts + reviewer instructions to describe the admin reply panel
(after item 1's video exists).

### ⚪ 11. Small fixes found in the audit
- All pages declare `lang="en-US"`, Spanish ones too (WordPress leftover).
- `www.ocoabay.com` serves the site directly — add a redirect to `ocoabay.com`.
- Instagram contact names show as numeric IDs (Meta only shares names after App Review approval).

### ⚪ 12. Cleanup
Remove the unused in-house monitor: `functions/api/cron/site-monitor.js`, the `ocoabay-monitor`
Worker and its `MONITOR` binding (replaced by UptimeRobot). The temporary
`functions/api/admin/whatsapp-register.js` endpoint can go once item 4 is done.

---

## Done recently (for reference)
- 2026-10-27 · TODO list created.
- 2026-10-22 · Admin: connected Meta accounts panel, Instagram tab, channel-aware reply with real
  delivery check.
- 2026-10-19 · **ocoabay.com cut over** to the new system (DNS + SSL + PUBLIC_URL); cause of the
  outage documented (proxied WP Engine records since 30 July).
- 2026-10-19 · Home hero slideshow + hidden sections fixed (missing Elementor files replaced by a
  fallback script); YouTube video pop-up rebuilt (ES/EN); 1,288 old-host image links made local.
- 2026-10-19 · UptimeRobot monitoring set up.
- 2026-09-29 · WhatsApp bot live on +1 809-866-1007.
