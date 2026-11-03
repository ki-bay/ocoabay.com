# Blog + Instagram/Facebook automation — plan

Status: **Phase 1 (blog engine) live 2026-11-03** — first article saved as a draft, awaiting approval.
Approach (user, 2026-11-03): same technique as the KiBay pipeline (`Kibay/kibay.com.do/workers/drive-pipeline`:
Drive → AI → blog → FB/IG), but **only OcoaBay accounts** (ocoabay.com blog, Page OcoaBay, @ocoabayrd,
Neon). Photos come from the public Drive folder via `ocoabay.com/blog-img/<driveId>.jpg` (no Google
credentials); KiBay's service account, Supabase, Meta tokens and LinkedIn are not used.
Instagram history analysis: §8. Post design spec (copied from the last 2 posts): §9.

## 1. Goal

One weekly flow that turns a topic into a bilingual blog article on ocoabay.com **and** matching posts
on Instagram (@ocoabayrd) and Facebook (Page OcoaBay) — with a human approving before anything is
published. Purpose: bring Google traffic to ocoabay.com and keep social channels active, both pointing
visitors to bookings (Wine Tour, Full Experience, Club House) and the shop.

## 2. What exists today (reused, not rebuilt)

| Need | Already in production |
|---|---|
| AI writing | Claude API (same key as the chat/WhatsApp/Instagram bot) |
| Storage | Neon Postgres |
| Scheduling | Worker cron jobs (no free cron slot left — the blog jobs join the existing hourly + daily schedules) |
| Approval UI | ocoabay.com/admin (add a "Blog & Social" tab) |
| Email | Brevo (draft-ready notifications) |
| Meta connection | System user token for Page OcoaBay + @ocoabayrd (token already lists `instagram_content_publish`) |
| Photos | Google Drive folder (coming) + 244 site photos in `/wp-content/uploads/` as fallback |
| Blog | **none** — `/blog/` is 404 (WordPress blog was not carried over) |

## 3. The weekly flow

```
Monday 08:00 (DR)      ┌───────────────────────────────────────────────┐
  cron: pick topic ───▶│ AI writes draft: ES article + EN article,      │
  from content calendar│ meta title/description, IG caption + hashtags, │
                       │ FB text; suggests 1–3 photos from the library  │
                       └───────────────┬───────────────────────────────┘
                                       ▼
                     Email to approver: "Draft ready — review"
                                       ▼
                 /admin → Blog & Social: edit text, swap photo,
                 pick publish date/time → [Approve]  (or [Regenerate] / [Reject])
                                       ▼
   at the scheduled time (hourly cron checks):
     1. publish article  →  ocoabay.com/blog/<slug>/  +  /en/blog/<slug>/
     2. post to Facebook Page   (photo + text + link to the article)
     3. post to Instagram       (photo or carousel + caption; "link in bio")
     4. record post IDs/links; email "Published ✓" with all three links
```

Nothing is published without the **Approve** click. If a post fails (token, image format, Meta
error), the article stays live and the email says exactly which channel failed and why.

## 4. Building blocks

### 4.1 Blog on ocoabay.com (bilingual — always ES + EN pairs)
- Tables: `blog_posts` (slug, status draft/approved/published, publish_at, topic, photo URLs),
  `blog_translations` (lang, title, body, meta description), `social_posts` (channel, status,
  external_id, permalink, error).
- Pages rendered by the Worker in the site's existing look: `/blog/` (ES list), `/blog/<slug>/`,
  `/en/blog/` and `/en/blog/<slug>/` — with hreflang ES↔EN, Article schema, OG image, sitemap entry.
- Every article ends with a booking call-to-action (link built by the same code the chat uses).
- "Blog" link added to the menu (ES + EN).

### 4.2 AI writer
- Input: topic + target experience/product + language + the existing knowledge base (prices, session
  times, policies) so facts match the booking system.
- Output: ES article (600–900 words), EN article (translated and localised, not literal), SEO
  title/description, IG caption (≤ 2,200 chars, 8–15 hashtags), FB text, alt text for photos.
- Rules: no invented prices/dates (pulled from the system), OcoaBay tone, no medical/alcohol claims,
  alcohol posts follow Meta's alcohol content rules (no targeting minors, responsible-drinking tone).
- Cost estimate: a few cents per article (Claude Sonnet).

### 4.3 Photos
- Default: pick from the 244 site photos, tagged once (AI-generated tags: vineyard, wine, pool,
  food, landscape…) so the writer can choose relevant ones.
- Approver can swap the photo or upload a new one in the admin.
- Instagram requires JPEG, aspect ratio 4:5 to 1.91:1, public URL — the Worker serves a resized
  JPEG copy (`/social-img/<id>.jpg`).
- AI-generated images: not recommended for a real place (looks fake, trust/Meta policy risk).

### 4.4 Publishing to Meta
- **Facebook:** `POST /{page-id}/photos` (photo + message incl. article link). Needs
  `pages_manage_posts` + `pages_read_engagement` on the token.
- **Instagram:** `POST /{ig-id}/media` (image_url + caption) → `POST /{ig-id}/media_publish`.
  Carousels: up to 10 photos. Needs `instagram_content_publish` + `instagram_basic`.
  Instagram does not allow clickable links in captions → caption says "link in bio"; bio link should
  point to ocoabay.com/blog/ (or a small link page).
- **App Review question (to verify first, step 0):** publishing only to OcoaBay's *own* Page and
  Instagram, with a system user of the business that owns the app, is expected to work with
  **Standard Access** — unlike the DM bot, no outside users are involved. If Meta still demands
  Advanced Access for `pages_manage_posts`/`instagram_content_publish`, the screencast is easy here
  (the admin "Approve → posted" flow is a visible send action), but it adds weeks.

### 4.5 Content calendar
- Starter list of ~24 topics (6 months weekly), e.g.: harvest season · how tropical wine is made ·
  KiBay mango-passion wine · a day at the Club House · weekend getaway from Santo Domingo (90 min) ·
  wine & food pairing with the wood-fired menu · sustainability/organic gardens · events &
  weddings · holidays (Constitution Day, Christmas, Valentine's) · behind the scenes with the team.
- Seasonal/holiday topics auto-prioritised by date; approver can add topics in admin.

## 5. Phases and effort

| Phase | What | Effort (Claude) | You |
|---|---|---|---|
| 0 | Verify Meta permissions for posting to own Page/IG (one test post to FB + IG, deleted after) | 1 h | approve the test |
| 1 | Blog engine: tables, ES/EN pages, list pages, menu link, sitemap, SEO tags | 1 day | — |
| 2 | AI writer + photo tagging + content calendar | 1 day | review 2–3 sample articles, adjust tone |
| 3 | Admin "Blog & Social" tab: review/edit/approve/schedule; draft + published emails | 1 day | — |
| 4 | Auto-posting to Facebook + Instagram, error handling, published-links email | ½–1 day | — |
| 5 | Run 2 weeks with approval; then decide on frequency / less manual review | — | approve weekly (~10 min) |

**Total ≈ 4 working days** of build, delivered phase by phase (blog can go live before social posting).

### Phase 1 — built 2026-11-03
- Tables `blog_posts`, `blog_translations`, `social_posts` (db/blog.sql).
- `functions/_lib/blog.js`: pages rendered inside the real site shell (/sostenibilidad/ for ES,
  /sustainability/ for EN) with title/meta/canonical/OG/hreflang/BlogPosting schema; header flag
  points to the translation; drafts viewable with `?preview=<HMAC>`.
- Routes: `/blog/`, `/blog/<slug>/`, `/en/blog/`, `/en/blog/<slug>/`, `/blog-sitemap.xml` (added to
  sitemap_index.xml), `/blog-img/<driveId>.jpg` (Drive photo proxy, edge-cached 30 days).
- `public/assets/blog.css` (Barlow, #74181B, cream; CTA box in the Instagram-card burgundy/gold).
- Not yet: "Blog" menu link (add when the first article is published), admin approval tab (phase 3).

## 6. Risks

| Risk | Mitigation |
|---|---|
| Meta requires App Review for publishing | Step 0 checks before building the social part; blog value is independent of it |
| AI writes wrong prices/times | Facts injected from the live system; human approval before publishing |
| Alcohol-related content restrictions on Meta | Responsible tone rules in the writer; no "buy alcohol" calls to action on IG/FB — link to experiences instead |
| Repetitive/generic content | Topic calendar + real photos + approver edits; not more than 1 article/week at start |
| Token expiry / Meta API changes | Failure email names the channel and error; article publishing never depends on Meta |
| No free cron slot | Jobs run inside the existing hourly + daily schedules |

## 7. Decisions (answered 2026-11-02)

| # | Question | Decision |
|---|---|---|
| 1 | Frequency | **1 blog article per week** (ES + EN) |
| 2 | Approver | **info@babulashots.pl** |
| 3 | Approval | **Always required** — nothing goes out without Approve |
| 4 | Topics | **Changed 2026-11-03 → §7b**: every piece = winery visit + KiBay Espumante in the can (mango y chinola). Seasonal hooks (vendimia, holidays, Club House weekend) still welcome as the angle |
| 5 | Photos | **Google Drive folder** (user will send the link); site photos only as fallback |
| 6 | IG/FB format | **4-slide carousel**: slide 1 = real photo from Drive, slides 2–4 = text cards in the same style as the last 2 posts (§9) |
| 7 | Posting days | **Thursday + Saturday**, both mainly **inviting people to come**: winery tour, excursions, Casa Club / Club House |

Resulting weekly rhythm:

| When (DR time) | What |
|---|---|
| Monday 08:00 | Drafts generated → email to info@babulashots.pl |
| Thursday **12:30** | Blog article goes live + carousel on IG + FB ("plan your weekend", links the article) |
| Saturday **09:30** | Carousel on IG + FB ("¿Todavía sin planes? Estás a tiempo" — same-day invite) |

Times chosen from the account's own data: 2025–26 posts cluster at 12:00–14:00 and 19:00–20:00 DR;
the Saturday post goes out in the morning so people can still decide to drive down that day (1.5 h).
Approver can change any time in the admin.

Language: blog always ES + EN. Instagram/Facebook have been Spanish-only for 12 years — captions stay
**Spanish first, with a short English paragraph below** (tourists/expats), cards in Spanish.

**Step 0 result (2026-11-02, read-only check):** system user token is permanent and already has
`instagram_content_publish` + `instagram_basic` (IG publishing quota 0/100 per day) → **Instagram
posting is ready, no App Review needed.** Facebook is missing **`pages_manage_posts`** → regenerate
the system user token with it ticked (TODO 5b).

## 7b. Content rule (changed by user 2026-11-03) — every article and post = winery visit + KiBay Espumante

The Drive photos are about OcoaBay's **new product, KiBay Espumante in the can**. Every blog article and
every IG/FB post must combine both:
1. **Come and experience the winery** — Wine Tour / tasting / Full Experience / Casa Club, booking CTA.
2. **Discover KiBay Espumante** there — the new sparkling wine in the can, mango y chinola.

Approved product facts (source: kibay.com.do i18n `productSparklingMain/Can.json`) — use only these:
naturally fermented mango + chinola (passion fruit), "fermentado, no saborizado"; no artificial sugars,
flavourings or additives; **250 ml recyclable aluminium can**; **6 % ABV**; serve 6–8 °C; pairs with
ceviche, seafood, soft cheeses, fruit desserts; also a 750 ml bottle; made at Ocoa Bay.
Experience facts (prices, session times, opening days, cancellation) come from `loadKB()` as today.

Drive folder (2026-11-03): **163 photos** (22 named .webp + 141 "…excursion#.jpg"; subfolder empty):
~17 KiBay can lifestyle · ~16 Casa Club/pool · ~26 bottles · ~46 tasting deck · 5 vineyard/bodega ·
~42 drone · ~11 gardens/details. Rules: hero/slide 1 = a KiBay-can photo when possible; supporting
photos from tasting/pool/drone; track used photo IDs and don't reuse a hero within 8 weeks;
**never use photos with children in alcohol content** (files "…excursion94/95/96/97/98.jpg" — the girls
on the deck); responsible-drinking line in every article; no "buy alcohol" CTA on IG/FB — CTA is the visit.

## 8. Instagram history analysis (@ocoabayrd, read via Graph API 2026-11-02)

- **1,171 posts since May 2014**; Facebook Page: 377 posts since July 2022 (same content as IG).
- Engagement: average likes/post ~280–440 in 2017–2023, **135 in 2025, 65 in 2026**. Posting became
  irregular (some months 0–2 posts). Regular posting is the first fix.
- What worked best, all-time: **sunsets over the bay** (#1 2,528 likes; #3 1,994), aerial views,
  "paradise in the South", vineyard colour, wine + goat-cheese pairing, educational ("Higos: no son
  frutas"). Since 2025: **@Andariego video/collab** (676, 545, 407), **Clubhouse** carousel (560),
  sunset carousel (375), influencer visit (302), **Vendimia/harvest** (298, March).
- Last 2 posts (25 + 26 Oct 2026, the AI-made carousels): **53 and 117 likes** — the 117 is the
  best 2026 post except the harvest announcement. The format works.
- Captions that work: a question hook ("¿Todavía sin planes?"), 3–4 concrete things to do (vines,
  tasting, wood-fired lunch, infinity pool, sunset), "a 1.5 h de Santo Domingo", booking link
  `ocoabay.com/reservacion` + "link en la bio", 5–10 hashtags.
- Hashtags to reuse: #OcoaBay #VinoDominicano #Enoturismo #PlanesRD #OcoaBayWines #WineTour
  #RepublicaDominicana #BahiaDeOcoa #ComunidadDeLaVid #RDLoTieneTodo.
- Seasonal anchors: Vendimia (harvest) early March · holidays already posted (Restauración 16 Aug,
  Mercedes 24 Sept) + Independencia 27 Feb, Constitución 6 Nov, Navidad/Año Nuevo, San Valentín,
  Día de las Madres (last Sunday of May) · Club House weekends all year.
- kibay.com.do: KiBay's own shop ("Espumante & Caribbean Wine Shop", mango + chinola tropical wine) —
  KiBay posts point to the shop, experience posts point to ocoabay.com/reservacion.

## 9. Carousel design spec (matches the 25–26 Oct posts)

- Size **2160 × 2700 (4:5)**, 4 slides.
- Slide 1: real photo (Drive), no text overlay.
- Slides 2–4: background **#6A2A2B** (burgundy), heading cream **#FBEFE6**-ish, accent **gold
  ~#E8C46A**. Top-left "OCOABAY" small spaced caps. Gold eyebrow in caps ("HOY, DOMINGO",
  "CUENTA REGRESIVA"). Big heavy tight sans-serif heading. Body in light weight.
- Slide types: **hook** (question + gold answer line) · **list** (01–04 gold numbers, thin dividers,
  optional sub-line) · **CTA** (gold rounded box "Reserva aquí → ocoabay.com/reservacion", "Link en la
  bio", footer "La comunidad de la vid").
- Bottom: progress dots left (active = gold pill), small CTA with arrow right ("Mira lo que te espera →").
- Rendered automatically inside the Worker (Satori + resvg → JPEG), so the AI writes only the words;
  the layout is fixed and always on-brand. The approver sees the 4 slides in the admin before approving.

## 10. Daily posting plan until the Drive photos run out (2026-11-03)

User decision: post **every day** on Instagram + Facebook (OcoaBay only), weekend posts at **09:00 DR**
(confirmed), weekdays 12:30 DR (proposed). Format = §9 carousel, copy by weekday (`public/assets/social-cards.js`).

**Capacity: 89 days** — 163 photos → 89 distinct moments (bursts of near-identical shots count once;
the 5 photos with children are excluded): KiBay can 15 · tasting 19 · drone 20 · bottles 15 · pool 10 ·
garden/team/details/vineyard/bodega 10. One photo per day (slide 1; slides 2–4 are text cards).

If it starts **Mon 9 Nov 2026 → last post Fri 5 Feb 2027** (12 weeks + 5 days).
- 13 Thursdays = blog article + "2 días" carousel, each with a **KiBay-can** photo (13 of 15).
- Mon–Fri countdown (5/4/3/2 días/Mañana), Sat–Sun "Hoy · ¿Todavía sin planes? Estás a tiempo".
- Holidays marked (Navidad 25/12, Año Nuevo 1/1, Reyes 6/1, Altagracia 21/1, Duarte 26/1) → 09:00,
  "abrimos hoy" variant (template still to add).
- Full schedule: `docs/social-schedule.csv` (date, time, kind, category, Drive file) and the calendar image
  on the Desktop ("OcoaBay posting calendar (89 days).jpg").
- After day 89: new photos in the Drive folder extend it automatically (same rules); otherwise reuse the
  best performers no sooner than 8 weeks later.

**Built 2026-11-03 (start moved to Thu 5 Nov 2026 → last post Mon 1 Feb 2027; holidays on their
observed dates per Ley 139-97 — 9/11, 25/12, 1/1, 4/1, 21/1, 25/1 — confirm):**
- Images pre-rendered (1080×1350): `public/social/photos/<driveId>.jpg` (89) + `public/social/cards/
  dow0..6|holiday-s2..4.jpg` (24), from `public/assets/social-cards.{js,css}` via headless Chrome.
- `social_posts` (kind 'daily', 89 rows, status pending → approved → published/skipped/failed/missed).
- `/api/cron/social-publish` (every 15 min): publishes approved blog articles at publish_at, posts the
  due approved carousel (IG carousel API; FB multi-photo post), skips unapproved posts, emails failures.
  Never posts more than 6 h late.
- `/api/cron/social-weekly` (hourly): Friday 10:00 DR email of next Mon–Sun to SOCIAL_APPROVER
  (default info@babulashots.pl) with signed "Aprobar esta semana" → confirmation page → POST approves.
- Admin → Social tab: per week Approve week / Approve / Skip / Undo / edit caption / re-send email.
- Tokens: IG_PUBLISH_TOKEN (Worker secret, verified instagram_content_publish — IG containers tested
  FINISHED 2026-11-03, not published). Facebook waits for META_PUBLISH_TOKEN (`pages_manage_posts`).
- Still to do: AI writer for the 12 remaining Thursday articles (next: 12 Nov), "Blog" menu link once
  the first article is live.
