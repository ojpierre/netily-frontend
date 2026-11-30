# Netily Wrapped 2026: Design Plan

> A story-style recap that closes the year for every ISP on Netily: their numbers, made into a moment.
> Inspired by the "year wrapped" format popularised by music apps; built entirely in our own visual language.

**Status:** Decisions made, ready to build (see §15) · **Owner:** Product / Design · **Target launch:** 10 Dec 2026 · **Live until:** 31 Jan 2027

---

## 1. Why we're doing this

Running a small ISP is lonely, unglamorous work: chasing payments, climbing poles, fixing routers at 11pm. Most of our tenants never see the size of what they built in a year, because the dashboard shows *today*, not *the story*.

Netily Wrapped exists to:

| Goal | What success looks like |
|---|---|
| **Make ISPs feel seen and appreciated** | Owners finish the story and say "I didn't realise we did that much." |
| **Strengthen the relationship with Netily** | We come across as a partner celebrating with them, not a tool billing them. |
| **Create a sharing moment** | Owners post their share card on WhatsApp Status, X, LinkedIn and Facebook, which is free, credible word-of-mouth for Netily. |
| **Set up 2027 renewals** | They end the experience feeling momentum, just before January renewals. |

**What it is *not*:** a report, a performance review, or an upsell. No charts with axes, no red numbers, no "you could have done better". It is a celebration.

---

## 2. Design principles

1. **Celebrate, never shame.** Every stat is framed as an achievement. Anything that could read as negative (churn, failed payments, SLA breaches, outages) is **excluded**, not softened.
2. **One idea per screen.** Each card has one hero number, one sentence and one visual. If a card needs a legend, it's the wrong card.
3. **Make big numbers human.** "48.2 TB" means nothing. "Enough data to stream 16,000 football matches" lands. Every hero number gets a relatable translation, rooted in Kenyan everyday life.
4. **Every ISP gets a great story, including small ones.** A 40-customer ISP must feel as proud as a 4,000-customer one. We use growth, firsts and ratios when absolute numbers are small, and skip cards that would look thin (see §7).
5. **Private by default, proud when shared.** Revenue and customer details never appear on share cards unless the owner explicitly turns them on.
6. **It should feel like an event.** It is visually distinct from the everyday dashboard: full-screen, kinetic, bold. Opening it should feel like opening a gift.
7. **Accessible and calm when needed.** Reduced motion, screen readers, pause anywhere, and no audio.

---

## 3. The experience at a glance

```
 Dashboard banner / SMS / email
            │
            ▼
   ┌──────────────────┐   tap / swipe / ← →     ┌──────────────────┐
   │  1. Unwrap intro │ ──────────────────────▶ │  2…11. Story     │
   └──────────────────┘                         │      cards       │
                                                └────────┬─────────┘
                                                         ▼
                                    ┌───────────────────────────────────┐
                                    │ 12. Your ISP personality          │
                                    │ 13. Thank you from the Netily team│
                                    │ 14. Summary + Share               │
                                    └───────────────────────────────────┘
```

- **Format:** vertical story (9:16), the way people already consume WhatsApp Status and Instagram Stories.
- **Length:** 12–14 cards, about 90 seconds end to end. Cards that don't qualify are skipped, so the story never shows an empty card.
- **Route:** `/admin/wrapped` (**ISP owner only**), replayable any time while live.
- **Superadmin:** can open any tenant's Wrapped as many times as needed for testing and support (see §11). Superadmin views never count towards that tenant's analytics.

---

## 4. Story outline (card by card)

Every card below is shown to the **ISP owner**. Each card lists its **hero**, **copy**, **visual idea** and **data source**, so every card can be built from data we already store.

### 1 · Intro: "Unwrap"
- **Hero:** ISP logo + "2026"
- **Copy:** "{ISP name}, what a year. Let's look back at everything you built."
- **Visual:** the logo sits inside a pulsing signal ring; on tap the ring bursts into fibre strands that become the story's progress bar.
- **Data:** `Company` name/logo, `HotspotBranding` logo fallback.

### 2 · Your time with Netily
- **Hero:** `412 days`
- **Copy:** "You've been running on Netily since March 2025." (first-year tenants: "You joined us in June. Welcome to your first Netily year.")
- **Visual:** a calendar strip that fills day by day.
- **Data:** `Tenant.trial_start` / company created date.

### 3 · Customers you connected
- **Hero:** `+318 new customers`
- **Copy:** "That's 318 homes and businesses that got online because of you. March was your biggest month."
- **Visual:** dots light up on a stylised map/grid, one per customer (capped and scaled), with a pulse on the peak month.
- **Translation (small ISPs):** "You grew your network by 2.4×."
- **Data:** `Customer.created_at` in the year; peak month by count; growth = active at year end ÷ active on 1 Jan.

### 4 · Data you delivered
- **Hero:** `48.2 TB`
- **Copy:** "Enough to stream ~16,000 football matches in HD." (rotates through translations, see §8)
- **Visual:** a stream of packets fills a stadium silhouette or water tank.
- **Data:** `RadAcct` sum of `acctinputoctets + acctoutputoctets` with `acctstarttime` in the year (PPPoE + hotspot).

### 5 · Hours online
- **Hero:** `1.9 million hours`
- **Copy:** "Your customers spent 217 years online, combined, this year."
- **Visual:** a clock whose hands spin faster and faster and blur into a ring.
- **Data:** `RadAcct.acctsessiontime` sum.

### 6 · Your busiest moment
- **Hero:** `Sat 14 Dec · 9 pm`
- **Copy:** "At your peak, 742 people were online at the same time. Your network carried the whole neighbourhood."
- **Visual:** a skyline at night where windows light up as the count climbs.
- **Data:** peak concurrent sessions from `RadAcct` start/stop overlaps (computed hourly), or `DataUsage.hourly_peak` fallback.

### 7 · Hotspot hero *(only if the tenant runs hotspot)*
- **Hero:** `23,480 hotspot sessions`
- **Copy:** "Your favourite plan was **1 Hour · KES 20**, bought 9,112 times. 4,300 different people connected to your Wi-Fi."
- **Visual:** the plan card from their own captive portal theme, spinning in, stamped "Fan favourite".
- **Data:** `HotspotSession` (status active/completed) count; top `plan` by count; `HotspotClient.first_seen_at` in year for unique people.

### 8 · Payments that came in
- **Hero:** `31,207 payments`
- **Copy:** "Customers paid you about every 17 minutes, all year long."
- **Revenue line (shown to the owner; kept off share cards unless they switch it on):** "That's KES 4.1M collected through Netily."
- **Visual:** M-Pesa-green confirmation ticks rain down and stack into a tower.
- **Data:** `Payment` with `status=completed`, `payment_date` in year; interval = minutes in year ÷ count.

### 9 · Your most loyal customers
- **Hero:** `61%`
- **Copy:** "61% of your hotspot users came back again and again. People choose you."
- **Alt (PPPoE-heavy):** "Your longest-standing customer has been with you since 2023." (no names)
- **Visual:** a heart made of connection lines that beat once.
- **Data:** `HotspotClient.total_sessions > 1` ÷ unique clients; oldest active `Customer.activation_date`.

### 10 · Your hardest-working router
- **Hero:** router name, e.g. `Kahawa-West-CCR`
- **Copy:** "This one carried 38% of your traffic. Give it a pat."
- **Visual:** a router illustration with blinking LEDs and a small medal.
- **Data:** `RadAcct` grouped by `router` / `nasipaddress`, top by bytes.

### 11 · Support you gave *(only if tickets ≥ 20)*
- **Hero:** `186 tickets resolved`
- **Copy:** "And you answered most of them in under 2 hours."
- **Visual:** speech bubbles turning into ticks.
- **Data:** `SupportTicket.resolved_at` in year; median of `first_response_at − created_at`. Don't show response time if the median is above 24h (principle 1).

### 12 · Your ISP personality
A playful archetype, chosen by rules from their own stats. People love being described, and this is the most shared card in formats like this.

| Archetype | Rule (first match wins) | Line |
|---|---|---|
| **The Night Owl Network** | peak hour 21:00–02:00 | "Your network comes alive when the city sleeps." |
| **The Hotspot Hustler** | hotspot sessions > 70% of all sessions | "Coins, codes and connections: you made Wi-Fi a business." |
| **The Fibre Builder** | PPPoE customers grew ≥ 50% | "You're wiring homes, one strand at a time." |
| **The Community Pillar** | repeat-customer rate ≥ 60% | "People don't just use you, they stay." |
| **The Rocket** | tenant age < 12 months and ≥ 100 customers | "Year one, and already flying." |
| **The Steady Hand** | fallback | "Reliable, consistent, always on. The best ISPs are." |

- **Visual:** an illustrated badge per archetype (custom set of 6), presented like a trading card.

### 13 · Thank you
- **Copy:** "From all of us at Netily: thank you for building with us in 2026. Every customer you connected made Kenya a little more connected. Here's to 2027."
- Signed with a quick, loose **handwritten scrawl**, the kind a doctor signs a prescription with, above "The Netily Team". It's an inline SVG path that **draws itself in** (stroke animation, ~1.2s) as the card appears, and is shown complete under reduced motion. No photo needed.
- **Small 2027 teaser:** one line about what's coming (no hard sell).

### 14 · Summary + share
- A single poster with their top 4 stats + archetype + logo, shown on screen with:
  - **Download image** (Stories 1080×1920 and Feed 1080×1350)
  - **Share** (native share sheet on mobile → WhatsApp Status / Instagram / X)
  - **Copy link** (public, read-only share page, see §9)
  - Toggle: **"Include revenue on my card"** (off by default)
- Footer on every share image: "Powered by Netily · netily.co.ke", subtle and not a billboard.

---

## 5. Visual direction

### Mood
**"Signal at night."** Deep, saturated backgrounds; luminous type and light trails; the visual vocabulary of networks (signal rings, fibre strands, packets, LEDs) turned into celebration. It sits in the same family as our motion themes (Fibre Pulse, Airwave, Packet Flow), so it feels unmistakably Netily, but louder.

### Colour
- Each card gets its **own two-colour gradient world** (e.g. electric violet → hot coral; deep teal → lime; midnight → amber) so every tap feels like a new scene.
- 6 palettes rotate through the story; the share poster uses the palette of the ISP's archetype.
- **Contrast rule:** hero numbers and body copy must hit WCAG AA against the darkest part of their gradient. Check each palette in both the story and the exported PNG.
- Optional: one palette tinted from the ISP's own brand colour (from `HotspotBranding`) on the intro and share card, which makes it feel personally theirs.

### Typography
- **Display:** a heavy, condensed variable face for hero numbers (huge, 96–180px on mobile), set tight (−0.03em), with tabular figures for count-ups.
- **Body:** our existing UI face for sentences, 18–22px, short lines (≤ 32 characters per line on mobile).
- Kinetic type: words enter one at a time on key lines; numbers **count up** with an ease-out that settles on the final value.

### Texture & shape
- Film-grain overlay (CSS noise, 3–4% opacity) for warmth and to break up flat gradients.
- Organic blob shapes and signal rings drift slowly behind content (transform-only animation).
- Custom illustrations: archetype badges (6) and the hero router. Everything else is CSS/SVG.

### Motion
- **Library:** `framer-motion` (already installed), with no new animation dependencies.
- **Card transition:** the outgoing card scales to 0.96 and fades as the incoming one slides up with a spring (stiffness ~260, damping ~28).
- **Rhythm per card:** background (0ms) → hero number count-up (150ms, ~1.2s) → sentence words (after the count settles) → supporting visual loop.
- **Auto-advance:** 6–8s per card (longer for text-heavy cards); progress bars at top fill in real time.
- **`prefers-reduced-motion`:** no count-ups (final numbers shown immediately), crossfade transitions only, decorative loops off, and auto-advance **disabled** (tap to proceed).

---

## 6. Interaction design

| Input | Action |
|---|---|
| Tap right third / → / Space | Next card |
| Tap left third / ← | Previous card |
| Press and hold / P | Pause (progress bar freezes, motion pauses) |
| Swipe down / Esc | Exit to dashboard (remembers position for 24h) |
| Pause button (always visible) | Same as hold; needed for accessibility |

- **Mobile first:** full-bleed 9:16, safe-area insets respected, and the dashboard nav is hidden.
- **Desktop:** the story plays in a centred phone-ratio stage (max 460px wide) over a blurred, animated echo of the current card's palette; arrow buttons appear on the sides.
- **Loading:** the payload is fetched once up front (one request, about 5 KB JSON), and all cards render from it, so there are no spinners mid-story. Illustrations are preloaded during the intro.
- **No audio.** Sound is a liability in offices and matatus, and it isn't needed.

---

## 7. Edge cases & fairness rules

| Situation | Behaviour |
|---|---|
| Tenant younger than 60 days | **"Welcome" edition:** 5 cards (intro, joined, first customers, first payment, thank you). No archetype. |
| A stat below its threshold (e.g. < 20 tickets, < 50 hotspot sessions) | Card is skipped silently. |
| Small absolute numbers | Use growth multipliers or "firsts" ("Your first 100 customers"). |
| No hotspot, PPPoE only (or vice versa) | Hotspot / PPPoE-specific cards skipped; archetype rules still work. |
| Suspended / unpaid tenants | Still eligible. Appreciation isn't conditional, and this can help win them back. |
| Demo tenant (`demo.netily.co.ke`) | Gets a polished seeded story, which doubles as a sales demo. |
| Data gaps (RADIUS accounting not enabled for part of the year) | Use only cards whose source is complete; copy says "this year on Netily", never claims a full year. |
| Time zone | All date maths in `Africa/Nairobi`. "Busiest moment" shown in local time. |
| Currency | KES formatting via existing currency helpers; revenue rounded ("KES 4.1M"). |

---

## 8. Human translations (the "make it land" library)

All translations are deterministic, chosen by magnitude so the number reads well, and kept honest. The assumptions are documented in code.

| Metric | Translation | Assumption |
|---|---|---|
| Data | "≈ N football matches streamed in HD" | ~3 GB per 90-min HD match |
| Data | "≈ N hours of YouTube" | ~1 GB per hour at 720p |
| Data | "≈ N million WhatsApp voice notes" | ~100 KB per 1-min note |
| Hours online | "N years of time online, combined" | hours ÷ 8,760 |
| Payments | "a payment every N minutes" | 525,600 ÷ count |
| Customers | "N× more customers than on 1 January" | active end ÷ active start |
| Customers | "enough people to fill N matatus" (for < 500) | 14 seats per matatu |

---

## 9. Sharing & privacy

- **Share images** are generated server-side with Next.js `ImageResponse` (`next/og`, built in, no new dependency) at `/api/wrapped/og?token=…&format=story|feed`. This gives pixel-identical output on every device, and the fonts and palettes are baked in.
- **Public share page:** `netily.co.ke/wrapped/2026/{share_token}`, read-only, showing only share-safe stats, with an OG image so links unfurl nicely on WhatsApp and X. The owner can revoke the link at any time.
- **Never shared:** revenue (unless toggled on), customer names, phone numbers, router IPs, locations finer than town level.
- The share token is random (not the tenant id) and is created only when the owner first taps Share.

---

## 10. Entry points & announcement

| When | Channel | Message |
|---|---|---|
| Launch day | **Dashboard banner** (top of `/admin`, owner only, dismissible, gift-box animation) | "Your Netily Wrapped 2026 is ready 🎁 See what you built" |
| Launch day | **SMS** to owner (single 160-char segment) | "{Name}, your Netily Wrapped 2026 is ready! See everything you built this year: {link}" |
| Launch day | **Email** with a teaser of their hero number | Subject: "You connected {N} people in 2026" |
| Throughout | **Sidebar entry** (gift icon + "Wrapped 2026", with a dot until opened, owner only) | Removed after 31 Jan |
| After completion | Banner changes to "Replay · Share your card" | |

The banner and notifications are suppressed for tenants younger than 14 days (too early to celebrate).

---

## 11. Technical approach

### Backend (Django, `apps/analytics`)
- **`NetilyWrapped` model** (tenant schema): `year`, `payload` (JSON), `version`, `computed_at`, `share_token`, `share_revenue` (bool), `first_viewed_at`, `completed_at`, `shared_at`.
- **Celery task `compute_wrapped(year)`** runs per tenant during off-peak hours (02:00–05:00 EAT), staggered so heavy RADIUS aggregations don't overlap. It computes all metrics, card eligibility and the archetype into one payload.
  - Runs nightly through December (copy says "this year"), then a **final freeze on 1 Jan** covering the full year.
- **Endpoints:**
  - `GET /api/v1/analytics/wrapped/2026/` returns the payload. **Permission:** the tenant's owner account only (other admin and staff roles get 403).
  - `POST …/events/` records `viewed`, `completed` and `shared` for analytics.
  - `POST …/share/` creates or revokes the share token and sets the revenue toggle.
  - `GET /api/v1/public/wrapped/{token}/` returns share-safe fields only.
- **Superadmin:**
  - a global on/off switch (`GlobalSystemSettings.wrapped_enabled`);
  - **"View as tenant"**: `GET /api/v1/superadmin/wrapped/2026/{tenant_id}/` opens the exact story an owner sees, unlimited times, works even while the feature is switched off (for testing before launch), and sends no `viewed` / `completed` / `shared` events;
  - a recompute button per tenant;
  - the **Platform Wrapped** recap (§17).

### Payload shape (sketch)
```json
{
  "year": 2026,
  "edition": "full",
  "isp": { "name": "Pink4 Networks", "logo": "…", "brand_color": "#e11d74", "joined_on": "2025-03-04" },
  "cards": [
    { "id": "customers", "eligible": true, "hero": 318, "peak_month": "2026-03", "growth": 2.4 },
    { "id": "data", "eligible": true, "bytes": 48200000000000, "translations": { "matches": 16000 } },
    { "id": "hotspot", "eligible": false }
  ],
  "archetype": "night_owl",
  "private": { "revenue_kes": 4100000 }
}
```

### Frontend (Next.js, `netily`)
- Route `app/admin/wrapped/page.tsx` (owner) and `app/superadmin/wrapped/[tenantId]/page.tsx` (view as tenant), both rendering the same `StoryPlayer` (progress, gestures, keyboard, pause, reduced motion) + one component per card in `components/wrapped/cards/`.
- Cards are **pure, data-in components**, so we can build a dev gallery that renders every card with fixture data (big ISP, tiny ISP, hotspot-only, welcome edition) for design QA.
- Public page `app/wrapped/[year]/[token]/page.tsx` + OG image route.

### Performance & risk notes
- **RADIUS accounting is the heavy table.** Aggregations must use `acctstarttime` ranges with an index; verify the index exists and run an `EXPLAIN` on the largest tenant before launch. If it's slow, aggregate month by month and sum the results.
- The story should be fully interactive in < 1.5s on a mid-range Android over 3G: one JSON request, no chart library, illustrations as SVG and lazy WebP.

---

## 12. Accessibility checklist

- [ ] Every card has an `aria-live="polite"` text equivalent ("Card 3 of 13: You connected 318 new customers…").
- [ ] Visible pause control; auto-advance stops under reduced motion.
- [ ] Nothing flashes more than 3 times per second.
- [ ] AA contrast for all text on its gradient, in the story and in exported images.
- [ ] Fully keyboard operable; focus is trapped in the player and returned on exit.
- [ ] Share images have descriptive `alt` text on the public page.

---

## 13. How we'll measure it

| Metric | Target |
|---|---|
| Eligible tenants who open it | ≥ 60% |
| Openers who reach the thank-you card | ≥ 70% |
| Completers who share or download | ≥ 25% |
| New sign-ups attributed to share links (UTM) | Tracked; any is a win |
| January renewal rate vs. last January | Up, especially among viewers |
| Qualitative | Owner messages and replies to the email (we'll read every one) |

---

## 14. Delivery plan

| Phase | Scope | Est. |
|---|---|---|
| **0 · Data audit** | Run every metric query against a production snapshot; confirm RADIUS coverage per tenant, index health, thresholds | 1 day |
| **1 · Backend** | `NetilyWrapped` model + migration, compute task, endpoints, superadmin toggle | 2 days |
| **2 · Story player** | Player shell, gestures, progress, reduced motion, dev card gallery | 2 days |
| **3 · Cards** | 14 cards, archetype system, translations library, illustrations | 3–4 days |
| **4 · Sharing** | OG image route (story + feed), public share page, token & revenue toggle | 1.5 days |
| **5 · Launch surfaces** | Dashboard banner, sidebar entry, SMS + email | 1 day |
| **6 · QA** | Fixture tenants (big / tiny / hotspot-only / PPPoE-only / welcome), real devices (Android Go, iPhone SE, desktop), accessibility pass | 1.5 days |

**Total:** about 2.5 weeks for one full-stack engineer + design support, plus about 1.5 days for Platform Wrapped (§17). Starting 1 December makes a **10 December** launch for the owner story realistic, with Platform Wrapped a few days later. If we need to cut scope, the core is cards 1–5, 8, 12–14 plus downloads; the public share page can follow a week later.

---

## 15. Decisions

| Question | Decision |
|---|---|
| **Name** | **Netily Wrapped 2026**, used everywhere: route, banner, SMS, email, share cards. |
| **Thank-you card** | A simple handwritten scrawl ("doctor's signature") that draws itself in, signed *The Netily Team*. No founder photo. |
| **Revenue** | Shown to owners in their story. Kept off share images and the public link unless the owner switches it on. |
| **Access** | ISP **owner only** (not other admins or staff). **Superadmin** can view any tenant's Wrapped unlimited times for testing and support, without affecting that tenant's stats. |
| **Platform recap** | Yes: a **Platform Wrapped** on the superadmin side (§17). |

---

## 16. Future: gift it forward (2027)

Let ISPs send **their customers** a mini recap ("You spent 412 hours online with Pink4 this year 💜") via SMS link, branded with the ISP's portal theme. It's a retention tool for them, and a reason for every ISP's customers to see the Netily experience. Not in scope for 2026.

---

## 17. Platform Wrapped (superadmin)

The same story format, telling **Netily's** year across every ISP. It lives at `/superadmin/wrapped` and serves two purposes: a moment for the Netily team, and a source of anonymised numbers for our own marketing.

**Cards** (all platform-wide, from the per-tenant payloads plus tenant records):

1. **ISPs on Netily:** total active ISPs, and how many joined this year ("42 new ISPs chose Netily in 2026").
2. **People connected:** total customers across all ISPs; new this year.
3. **Data delivered:** total TB, with the same human translations as §8.
4. **Payments processed:** total payment count; total value (internal only).
5. **Hotspot nation:** total hotspot sessions and unique hotspot users.
6. **The busiest day on Netily:** the platform's peak concurrent sessions.
7. **Where Netily lives:** a map of towns with ISPs on the platform (town level only).
8. **Fastest growing:** the top 5 ISPs by customer growth (internal only; useful for case studies and outreach).
9. **Team scoreboard:** support tickets resolved by Netily support, new features shipped.
10. **Thank you, team:** the same signature card, addressed to the Netily team.

**Two modes:**
- **Internal** (default): every card, including revenue and named ISPs.
- **Public / marketing**: a toggle hides revenue and ISP names, then exports a 1080×1920 / 1080×1350 share image and a public link `netily.co.ke/wrapped/2026/netily`. This can go on our socials and in the year-end email to all ISPs ("Together, we connected N people this year").

**Build:** a `compute_platform_wrapped(year)` task that runs after the per-tenant tasks and sums their frozen payloads. There is no second pass over RADIUS, so it costs almost nothing. It reuses the story player and card components, with a "Platform" palette.

**Estimate:** about 1.5 extra days on top of §14.
