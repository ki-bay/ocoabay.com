# Meta App Review — resubmission (4th), prepared 2026-11-02

App: **chat ocoabay** (1054467597063400). Previous rejection: 26 Sept 2026 — "Screencast Not Aligned
with Use Case Details": video must show (1) Meta login flow, (2) user granting access, (3) end-to-end
use case, (4) English UI + captions, (5) say if a system user token is used.

**Request these 4 only:** `pages_show_list`, `pages_manage_metadata`, `instagram_basic`,
`instagram_manage_messages`. **Remove `pages_messaging`** (Facebook Messenger, not used; Meta's
Instagram Messaging guide does not require it).

## 1. Before recording

- Browser language English. Close other tabs.
- Window A (normal): **ocoabay.com/admin → Conversations** (signed in).
- Window B (Incognito): **instagram.com** logged in as **ocoabay.tester**.
- Do it within one session: Instagram only allows replies within 24 h of the customer's message.
- Record with **⌘⇧5 → Record Entire Screen**. No voice needed — Claude adds captions afterwards.
- Go slowly: pause ~3 s on each screen so captions fit.

## 2. Recording order (≈3 min)

| # | Do | Caption (added by Claude) |
|---|---|---|
| 1 | Show the admin Conversations page | "OcoaBay Admin — staff inbox for customer messages from Instagram, WhatsApp and the website." |
| 2 | Point the mouse at **Connect with Facebook** | "Step 1 — A Page admin connects the OcoaBay Facebook Page and Instagram account with Facebook Login." |
| 3 | Click it → Facebook login (log in / Continue as …) | "Meta login flow (Facebook Login for Business)." |
| 4 | Select **OcoaBay** Page and **@ocoabayrd** → Continue | "The admin selects the Page and the Instagram account the app may use." |
| 5 | Permission screen → **Allow / Save** | "The admin grants: pages_show_list, pages_manage_metadata, instagram_basic, instagram_manage_messages." |
| 6 | Back in admin: green ✓ and the 4 green permissions; hover over them | "Connection confirmed. Each permission and what it is used for." |
| 7 | Point at the Page / Instagram cards | "pages_show_list + instagram_basic: the connected Page and Instagram account (name, picture, ID)." |
| 8 | Switch to Window B → DM **@ocoabayrd**: "Hi, what experiences do you have and what times?" | "Step 2 — A customer sends a direct message to @ocoabayrd on Instagram." |
| 9 | Wait for the automatic reply in Instagram | "pages_manage_metadata: the Page is subscribed to message webhooks, so the app receives the DM and replies automatically." |
| 10 | Window A → refresh → **Instagram** tab → **View** the new conversation | "instagram_manage_messages: the customer's message and the automatic reply appear in the staff inbox." |
| 11 | Type "Hi! This is Maria from OcoaBay, happy to help with your booking." → **Send on Instagram** → "✓ Delivered" | "Step 3 — Staff replies from the app. The 'Send on Instagram' button sends the message through the Instagram Messaging API." |
| 12 | Window B → the reply is in the customer's DMs | "The staff reply is delivered in the native Instagram app." |
| 13 | End on the admin | "Messages are processed server-to-server with a system user token; Facebook Login is used by the Page admin to connect and grant access." |

## 3. Texts to paste in the submission

### Reviewer instructions (App Review → "Notes for reviewer")
```
OcoaBay is a winery and tourism business in the Dominican Republic. This app powers OcoaBay's own
customer inbox: customers send Instagram direct messages to @ocoabayrd, an AI assistant answers common
questions (experiences, times, prices, bookings) and staff reply from the OcoaBay Admin panel.

The captioned screencast shows the complete flow:
0:00–0:37  Facebook Login for Business: the Page admin clicks "Connect with Facebook", chooses the
           OcoaBay Page and the @ocoabayrd Instagram account, reviews and grants the 4 permissions.
0:37–0:58  A customer sends a DM to @ocoabayrd; our server receives it (webhook) and replies automatically.
0:58–1:27  Staff open the conversation in OcoaBay Admin, type a reply and click "Send on Instagram"
           ("Delivered — accepted by Instagram").
1:27–1:50  The staff reply is delivered in the native Instagram client.

Test it yourself: send a direct message to @ocoabayrd from any Instagram account, or from our tester
account ocoabay.tester / <password>. An automatic reply arrives within seconds.

Important: incoming messages and automatic replies are processed server-to-server by our backend
(Cloudflare Worker) using a SYSTEM USER access token of the OcoaBay business, so no end-user login
happens for customers. Facebook Login is used by the Page admin to connect the Page and Instagram
account and grant the permissions, as shown in the screencast. The admin panel contains customers'
personal data and is restricted to OcoaBay staff. The app only accesses OcoaBay's own Page and
Instagram account.
```

### pages_show_list
```
Used to list the Facebook Pages the admin manages during Facebook Login, so the admin can select the
OcoaBay Page whose linked Instagram account (@ocoabayrd) receives customer messages. The admin panel
then shows the connected Page name, picture and ID ("Connected Meta accounts"). Shown in the
screencast at 0:00–0:37. Messages are processed server-to-server with a system user token.
```

### pages_manage_metadata
```
Used to subscribe the OcoaBay Page to webhooks for Instagram messaging events, so our server
receives each customer DM to @ocoabayrd in real time and the AI assistant can answer. Without it the
app cannot receive messages. Shown in the screencast: a customer DM arrives and is answered
automatically, then appears in the admin inbox. Messages are processed server-to-server with a
system user token of the OcoaBay business.
```

### instagram_basic
```
Used to read basic profile information of OcoaBay's own Instagram business account (@ocoabayrd:
username, name, profile picture, ID) to show staff which account they are replying from in the admin
panel ("Connected Meta accounts"), and as a prerequisite for Instagram messaging. We do not access
other users' profiles or media. Messages are processed server-to-server with a system user token.
```

### instagram_manage_messages
```
Used to receive customer direct messages sent to @ocoabayrd and to send replies: (1) an AI assistant
answers common questions automatically within the 24-hour messaging window, and (2) staff reply
manually from the OcoaBay admin panel with the "Send on Instagram" button. Shown in the screencast:
the customer DM, the automatic reply, the staff reply sent from the app, and its delivery in the
Instagram app. Only customers who message OcoaBay first are contacted. Messages are processed
server-to-server with a system user token of the OcoaBay business.
```

## 4. Upload

Request again → remove `pages_messaging` → for each of the 4 permissions: paste its text, tick the
agreement, upload **Desktop/OcoaBay App Review screencast (captioned).mp4** (same file for all 4) → Reviewer instructions → Submit.
