# Assistant Management & Analytics (superadmin) and the Shop Assistant

Status: plan for owner review, 2026-12-10. Written against `prod-frontend` and `prod-backend` as of today.
Companion to [ai-tenant-assistant-roadmap.md](ai-tenant-assistant-roadmap.md); this plan does not change its security rules.

## 1. Summary

Two pieces of work:

1. **Assistant Management & Analytics**: a superadmin area that answers four questions about the tenant assistant:
   - **Is it used?** Adoption across tenants and over time.
   - **Is it worth it?** Tokens, estimated cost, and the share of the daily budget used.
   - **Is it good?** Ratings, unanswered questions, errors and tool failures.
   - **Is it safe?** Redaction hits, denied tools and rate limits.

   It also gives superadmins the controls that today live only in environment variables.
2. **Shop Assistant**: an AI helper on the public shop that answers product and buying questions from the live catalogue and hands off to the cart, checkout or WhatsApp.

The research came from three slices:
- assistant data and telemetry (backend)
- superadmin UI patterns (frontend)
- shop knowledge and ordering (frontend and backend)

Every file reference below was checked in the code.

## 2. Who this is for, and what they need

| Person | Job to be done | What the screen must show |
|---|---|---|
| Platform owner | Decide whether the assistant earns its cost and should stay on, be widened, or be priced | Adoption trend, cost per tenant, tenants who use it versus those who don't, ratings |
| Superadmin on support duty | Spot a tenant who is stuck or getting bad answers | Per-tenant errors, down-votes, unanswered rate, last activity |
| Product and design | Learn what tenants ask, to build the next tools and help docs | Topics (from the tools used), unanswered questions grouped, tools never used |
| Security reviewer | Confirm nothing leaks and limits hold | Redaction hits, denied tool calls, rate-limit and budget events |

## 3. Design principles

1. **Metrics, not conversations.** By default superadmins see counts, tools, models, error codes and ratings, never question text.
   - `AIConversation.title` and `AIFeedback.reason` are tenant-written text, so they are content, not metrics.
   - Reading content needs the "act in tenant scope" flow in the roadmap (§5.7). That flow requires a reason, a banner and logging in `SuperAdminActivityLog`, and it is out of scope here.
2. **Native to the superadmin.**
   - Build from the kit in `app/superadmin/tenants/[id]/components/kit.tsx`: `Panel`, `StatTile`, `Delta`, `StatusPill`, `EmptyState`, `Bone`, `Segmented`, and the `num`/`money`/`compact` formatters. Move the kit to a shared folder first.
   - Use only slate/violet classes plus status colours, so all four superadmin themes (Midnight, Graphite, Lagoon, Ember) apply.
   - No hex colours in charts; use `--chart-1..5`.
3. **Fast by construction.** No live fan-out across every tenant schema on page load. An hourly rollup feeds the pages; live queries are only for "today" and a single-tenant drill-down.
4. **Honest numbers.** Every figure has a tooltip with its exact definition (section 6), and every estimate says so (for example "Est. cost").
5. **Actionable.** Each page ends in something a superadmin can do: open the tenant, switch the assistant off for them, raise their budget, or file the missing tool.

## 4. Information architecture

Navigation: add **Assistant** (`Sparkles` icon, the same icon tenants see) to the **Overview** group in `app/superadmin/layout.tsx`, after Analytics. Route prefix matching keeps it highlighted on sub-pages.

```
/superadmin/assistant                 Overview    (default tab)
/superadmin/assistant?tab=tenants     Tenants     (league table)
/superadmin/assistant?tab=quality     Quality     (ratings, unanswered, errors, tools)
/superadmin/assistant?tab=controls    Controls    (kill switch, per-tenant on/off, budgets, model)
/superadmin/tenants/[id]?tab=assistant  per-tenant Assistant tab (drill-down)
```

The tab is kept in the URL (`?tab=`), the same as the tenant detail page (`TABS`, `isTab`, `syncUrl`).

## 5. Screens

A single period control (`Segmented`: 7D · 30D · 90D) sits in the page header and applies to every tab. A refresh button sits next to it, and a "Data as of 14:00" caption shows the rollup time.

### 5.1 Overview

```
┌ Assistant ─────────────────────────────── [7D|30D|90D] [↻] ┐
│ Data as of 14:00 · Model gemini-3-flash-preview · Key ✓     │
├──────────┬──────────┬──────────┬──────────┬────────────────┤
│Questions │Active    │Tenants   │Helpful   │Est. cost       │
│ 4,812 ▲12%│users 138 │using 41/96│ 86% 👍  │ $38.40 ▲4%     │
├──────────┴──────────┴──────────┴──────────┴────────────────┤
│ Questions per day (stacked: answered / unanswered / error)  │
│ ▁▂▃▅▆▅▇█▆▇  hover = crosshair + tooltip, table view toggle  │
├────────────────────────────┬───────────────────────────────┤
│ What tenants ask (topics)  │ Needs attention                │
│ Subscribers ████████ 32%   │ ● 3 tenants hit budget today   │
│ Payments    █████ 21%      │ ● ACME: 40% errors (24h)       │
│ Advice      ████ 17%       │ ● 9 tenants enabled, unused 30d│
│ Hotspot     ███ 12% ...    │ → each row links to the tenant │
└────────────────────────────┴───────────────────────────────┘
```

- **KPI tiles:** the period-over-period `Delta` and a `foot` line on each, e.g. "Helpful = up-votes ÷ all ratings, 212 ratings". The tile with the biggest change gets the `featured` style.
- **Trend chart:** reuse the accessible SVG `RevenueChart` pattern (crosshair, keyboard, hidden table). Stacked series: answered, unanswered, error.
- **Topics:** derived from the tools called on each turn (section 7.3), not from reading text.
- **Needs attention:** at most 5 rows, rules in section 6.2, each linking to the tenant's Assistant tab.

### 5.2 Tenants (league table)

| Column | Notes |
|---|---|
| Tenant | Name and plan pill, links to the tenant's Assistant tab |
| Status | `StatusPill`: On / Off (tenant flag) / Not configured |
| Questions | In the period, with a sparkline |
| Active users | Distinct users who asked |
| Helpful % | `—` under 5 ratings |
| Unanswered % | Section 6 definition |
| Errors % | Model and tool errors ÷ turns |
| Budget used today | Bar; amber over 80%, red at 100% |
| Est. cost | In the period |
| Last used | Relative time |

- **Controls:** search (300 ms debounce), sort by any column, and filters (On/Off, "hit budget", "low rating", "never used"). Paginated 20 per page.
- **Row menu:** Open tenant · Turn assistant off/on · Set budget.
- **Empty state:** "No tenant has used the assistant in this period", with a link to Controls.

### 5.3 Quality

- **Ratings:** up/down over time, plus a breakdown by topic (a low-rated topic points to a weak tool).
- **Unanswered:** turns with no tool called, the fallback text, or a refusal phrase, grouped by the topic the user's page suggests (`page_context`, e.g. `/admin/olt`). This is the "build next" list: "38 unanswered on OLT pages, no OLT tool exists".
- **Tool health:** table of tool → calls, ok %, denied %, error %, p95 ms, redaction hits. Sorted by error % by default.
- **Model:** turns per model, fallback rate, Gemini HTTP errors by status. Needs new telemetry (section 7.2).
- **Safety strip:** denied tool calls, redaction hits (tools and text), and rate-limited and budget-exhausted events.

### 5.4 Controls

Use the `SettingsToggle` row pattern from the superadmin settings page and the Danger-zone row from `tenant-settings-tab.tsx`.

- **Platform:**
  - **Assistant enabled (kill switch):** today the `AI_ASSISTANT_ENABLED` env. Move it to a DB setting with the env as a hard override. Confirmation dialog.
  - **Model order:** read-only list from `get_models()`, with "Key configured ✓/✗".
  - **Default limits:** per-user per-minute, per-tenant per-hour and daily token budget. Show the env defaults and allow DB overrides.
- **Per tenant:** a searchable list with a Switch (writes `GlobalSystemSettings.ai_assistant_enabled` inside `schema_context` and clears the `ai:flag:{schema}` cache key) and a budget override field.
- **Rules for every change:**
  - Unsaved-changes bar (Discard / Save).
  - Logged in `SuperAdminActivityLog` with before and after values.
  - Toast confirmation.

### 5.5 Tenant detail › Assistant tab

Add `{ id: "assistant", label: "Assistant", icon: Sparkles }` to `TABS` before Settings. Contents:
- **Status row:** On/Off switch, budget used today, last used.
- **Usage:** four `StatTile`s (questions, active users, helpful %, est. cost) and a 30-day trend.
- **Activity:** top tools and topics; their unanswered pages; recent errors (codes only).
- **Insights shown:** counts by kind, dismissed versus acted on (needs telemetry, section 7.2).
- **"View conversations":** disabled, with a tooltip "Needs the audited tenant-scope access (roadmap §5.7)", so the boundary is visible rather than silently missing.

### 5.6 States

Every panel has the following states:
- **Loading:** a `Bone` skeleton.
- **Empty:** `EmptyState` with the reason and next step.
- **Error:** an inline error with retry, one per section using `Promise.allSettled`, as the tenant page does.
- **Stale:** if the rollup is over 2 hours old, show an amber "Data as of …" pill.

## 6. Metric definitions

### 6.1 Core

| Metric | Definition | Source |
|---|---|---|
| Questions | User `AIMessage` rows in the period | tenant schema → rollup |
| Turns | Assistant `AIMessage` rows | same |
| Active users | Distinct `AIConversation.user` with a message in the period | same |
| Tenants using | Tenants with ≥ 1 question in the period ÷ tenants with the assistant on | rollup + flag |
| Helpful % | `AIFeedback` up ÷ (up + down); hidden under 5 ratings | same |
| Unanswered % | Turns flagged `unanswered` ÷ turns (section 7.2) | new field |
| Error % | Failed turns (model or tool errors) ÷ attempted turns | new failure log |
| Tokens | Σ `input_tokens` + `output_tokens` on assistant messages | existing |
| Est. cost | Tokens × the price for `model_id` from a settings price table; computed in the rollup | new table |
| Budget used | Today's tokens ÷ the effective daily budget | existing + override |

### 6.2 "Needs attention" rules

Each row links to the tenant.
- Hit the daily budget today.
- Error % over 20% in the last 24 h with at least 10 turns.
- Helpful % under 60% with at least 10 ratings.
- Enabled but no questions in 30 days. These are adoption targets for customer success.
- Denied tool calls over 10 in 24 h. Usually a role or RBAC confusion worth a support call.

## 7. Backend work

### 7.1 Rollup (public schema)

New model `superadmin.AIUsageDaily`, unique on `(tenant, date)`:
- **Activity:** `questions`, `turns`, `conversations`, `active_users`.
- **Tokens:** `input_tokens`, `output_tokens`, `tokens_by_model` (JSON).
- **Tools:** `tool_calls_ok`, `tool_calls_denied`, `tool_calls_error`, `tool_counts` (JSON), `tool_p95_ms`.
- **Quality and safety:** `topics` (JSON), `unanswered`, `feedback_up`, `feedback_down`, `redaction_hits`.
- **Failures:** `errors_by_code` (JSON), `rate_limited`, `budget_exhausted` (bool).
- **Cost and freshness:** `est_cost_usd`, `computed_at`.

How it runs:
- A Celery beat task runs hourly and recomputes today and yesterday for every tenant.
- It uses `apps/superadmin/perf.py run_across_schemas`: UNION ALL in chunks of 40, with a per-schema fallback.
- Add indexes `AIToolCall(created_at)` and `AIMessage(role, created_at)` in the tenant schemas first, so the scans stay cheap. The token-budget check in `gateway.py` benefits too.

### 7.2 Telemetry gaps to close (tenant schema)

| Gap | Change |
|---|---|
| Turn latency and model time | `AIMessage.latency_ms`, `model_ms`, set in `chat.run_model_loop` |
| Gemini errors and fallbacks | `GeminiClient` returns its attempts list; store `fallback_used`, attempts on the message, and the code on failures |
| Rate-limit, budget and disabled refusals | Today they are raised before anything is written (`views.py` `ChatView` before `run_turn`). Add a small `AIEvent(kind, code, user, created_at)` table, or cache counters, written before raising |
| Unanswered | `AIMessage.unanswered` (bool): no tool called, the fallback text used, or a refusal |
| Topic | `AIMessage.topic`: rule-based from the tools called (subscribers, payments, hotspot, network, support, sms, advice, how-to, other) |
| Redaction hits in text | `AIMessage.redaction_hits` (today only the tool-level hits are stored) |
| Rounds per turn | `AIMessage.rounds` |
| Insight impressions and clicks | `AIInsightEvent(insight_kind, event: shown/clicked/dismissed)` |
| Retention purge | Celery task deleting conversations older than the tenant's retention setting (roadmap open question Q6) |

### 7.3 Endpoints (all `IsSuperAdmin`, public schema)

```
GET   /api/v1/superadmin/assistant/overview/?days=30
GET   /api/v1/superadmin/assistant/tenants/?days=30&search=&ordering=&status=&page=
GET   /api/v1/superadmin/assistant/quality/?days=30
GET   /api/v1/superadmin/assistant/tenants/<id>/?days=30      (single tenant; live for today)
GET   /api/v1/superadmin/assistant/controls/
PATCH /api/v1/superadmin/assistant/controls/                  (platform switch, default limits)
PATCH /api/v1/superadmin/assistant/tenants/<id>/controls/     (enabled, daily_token_budget)
```

- **Frontend API:** add `getAssistantOverview` and the other matching methods to `lib/superadmin-api.ts`, with the same `request<T>()`, auth refresh and error mapping.
- **Per-tenant overrides:** nullable `ai_daily_token_budget` and `ai_tenant_rate_per_hour` on the tenant-schema `GlobalSystemSettings`. `gateway.py` reads them with a 60 s cache, the same as the flag, and falls back to the env defaults.

## 8. Shop Assistant

### 8.1 What exists

- **A floating "Shop Support" pill is already on every shop page** (`shop-ui/components/shop-support-chat.tsx`, mounted in `app/shop/layout.tsx`, bottom-right). It is not AI: it has four quick replies and opens WhatsApp.
  - Its number is hard-coded (`254100034307`) and ignores the `whatsapp_number` setting.
  - It has a class typo, `text-whiteshadow-xl`.
  - **Decision:** upgrade this widget into the assistant. Do not add a second floating button.
- **Grounding data:**
  - Products: name, brand, category, price, sale price, summary, long description, spec bullets, in-the-box, support notes, spec sheet, warranty, variants, in stock or not.
  - Shop settings: contacts, shipping fee and free-shipping threshold, checkout notice.
  - Generated FAQs in `shop-seo.ts`.
  - A ready plain-text catalogue in `app/shop/llms.txt/route.ts`.
- **Missing for good answers:**
  - Delivery fees by region and delivery times.
  - A returns window.
  - Structured warranty terms.
  - Compatibility data.
  - Bulk and quote pricing, and VAT.
  - The assistant must say "I'll confirm that on WhatsApp" for these rather than guess.
- **Ordering:**
  - Cart in localStorage (`addItem`).
  - `POST /shop/checkout/` reprices from the database and sends an M-Pesa prompt.
  - Tracking needs the reference and a token.

### 8.2 Experience

```
Bottom-right pill  ✦ Ask the shop      (replaces "Shop Support"; z-50, Toaster moves to top-center)
┌ Shop assistant ─────────────────────────────── × ┐
│ Hi! Ask about routers, Wi-Fi, fibre or Starlink.  │
│ [Router for 200 hotspot users] [Delivery & M-Pesa]│  ← chips built from live categories
│                                                   │
│ You: Which MikroTik for a 200-user hotspot?       │
│ ✦ For ~200 hotspot users the hEX S is the entry   │
│   point; the RB5009 gives headroom …              │
│  ┌───────────────┐ ┌───────────────┐              │  ← product cards rendered from DATA
│  │ img  RB5009   │ │ img  hEX S    │              │    (price, stock pill, Add to cart,
│  │ KES 38,500 ●  │ │ KES 9,800 ●   │              │     View), never from model text
│  │ [Add] [View]  │ │ [Add] [View]  │              │
│  └───────────────┘ └───────────────┘              │
│ Need a quote for 10+? [Continue on WhatsApp →]    │
│ [ Ask anything…                            ↑ ]    │
└───────────────────────────────────────────────────┘
```

**Entry points:**
- The bottom-right pill.
- "Ask about this product" next to the WhatsApp button on product pages. It opens with the product preloaded.
- "Ask the assistant" in the catalogue's no-results state.
- An "Ask" hint in the header search.
- Hidden on `/shop/admin`; minimised on `/shop/checkout`.

**Handoffs:**
- Add to cart (existing `addItem`).
- View product.
- Checkout.
- WhatsApp, prefilled with product and quantity, using the `whatsapp_number` setting.
- `/shop/track` for order status. The assistant never asks for an order reference or token in chat.

### 8.3 Architecture

- **Route:** new Next route `app/internal-api/shop-chat/route.ts`, cloned from `sales-chat/route.ts`. It reuses:
  - the Gemini fallbacks
  - the 600-character message and 10-turn limits
  - the per-IP rate limit
  - truncation checks and the local fallback reply

  All data is public, so no Django endpoint is needed.
- **Retrieval:**
  - Score products from `getShopSnapshot()` (server-only, cached 600 s) against the question: name, brand, category, specs.
  - Inject the top 8 as compact records with slugs.
  - On a product page, always include that product.
- **Grounding rules:**
  - Prices, stock and delivery come only from the injected data.
  - The model returns `{ answer, product_slugs[] }`. The UI renders the cards from live data, so a price in a card can never be hallucinated.
  - Links are allowed only to `/shop/product/<slug>` from the retrieved set.
- **Fallback honesty:** when `snapshot.fallback` is true, prices are labelled "to be confirmed" and the assistant offers WhatsApp.
- **Abuse:**
  - Per-IP limit (move to Redis when there is more than one instance).
  - No order lookups.
  - Prompt-injection rules as in the tenant assistant.
- **Analytics:** log metadata only (question count, products shown, add-to-cart clicks, WhatsApp handoffs, unanswered) to a public-schema `ShopAssistantDaily`. Add a "Shop" tab to the superadmin Assistant area: conversion from chat to cart is the key number.

### 8.4 Production issue found during this research

On 2026-12-10, the live `/shop` page reported `fallback: true`: the production frontend server was not reading the shop API, so it served the copy of the catalogue built into the app (`shop-ui/lib/featured-catalog.ts`).

- **What visitors see is still the real range.** The built-in copy holds 54 of the 55 live products.
- **What doesn't reach the site:** anything changed in the superadmin since the copy was made, including the 55th product, price edits and the banners. The sitemap lists the same 54 products.
- **Where the fault is:** the same code run locally against the same API loads the live data, so the fault is in the server environment, not the code. `SHOP_API_URL` / `NEXT_PUBLIC_API_URL` must be reachable from inside the `netily_frontend` container, and the products request must finish within the 8 s limit in `shop-server.ts`.

This needs fixing before the shop assistant ships, so it answers from live prices and stock.

## 9. Delivery plan

| Phase | Scope | Size | Done when |
|---|---|---|---|
| 0 | Fix the production shop API reachability (8.4) | S | Live `/shop` shows `fallback:false`, the banners and all 55 products |
| 1 | Telemetry gaps (7.2) and indexes; failure event table | M | New fields filled on real turns; tests for each |
| 2 | Rollup model, task and endpoints (7.1, 7.3) | M | Hourly task under 60 s for all tenants; numbers match a direct per-tenant query |
| 3 | Superadmin UI: Overview, Tenants, tenant Assistant tab | L | All states built; themes verified; table view for every chart |
| 4 | Quality and Controls tabs, DB-backed switches and overrides | M | Toggle takes effect within 60 s; every change in `SuperAdminActivityLog` |
| 5 | Shop assistant v1 (pill upgrade, route, cards, handoffs) | L | Answers cite only live data; add-to-cart from chat works; rate limit holds |
| 6 | Shop tab in the superadmin Assistant area | S | Chat → cart conversion visible |

**Team split (junior designers, reviewed by the senior):**
- **Designer A:** Overview and Tenants. Wireframes → high-fidelity in the kit; chart and table states.
- **Designer B:** Quality and Controls. Metric tooltips copy, confirmation dialogs, the unsaved-changes bar.
- **Designer C:** Shop assistant. Pill, panel and product cards; product-page entry; mobile sheet layout; WhatsApp handoff copy.
- **Senior:** principles, metric definitions, privacy boundary, and the final pass on accessibility and themes.

**Design review checklist for every screen:**
- Keyboard reachable, visible focus.
- Colour is never the only signal.
- Charts have a table view.
- 320–1920 px with no overflow.
- All four superadmin themes.
- Numbers use `tabular-nums`.

## 10. Open questions for the owner

1. **Cost:** which per-token prices to use for the estimate, and in USD or KES?
2. **Pricing:** should the assistant become a paid add-on per plan? If yes, the Controls tab grows a plan-level default.
3. **Content access:** may superadmins ever read tenant questions? If yes, we build the audited tenant-scope flow from the roadmap first. Until then, metrics only.
4. **Retention:** how long to keep conversations per tenant (roadmap Q6)?
5. **Shop policies:** the shop needs real delivery fees and times, a returns window and warranty terms written once. The assistant will quote them word for word.

## 11. Progress tracker

### Done (2026-12-10)

- **Tenant assistant, account context and advice** (backend, `apps/ai_assistant`). Five new read tools:
  - `get_top_subscribers`
  - `get_hotspot_performance`
  - `get_retention_summary`
  - `get_payment_health`
  - `get_business_snapshot` (each section respects the user's role)

  The system prompt adds tool routing and a grounded "What I'd do" advisor section with an ISP playbook. Suggestions are updated, and the reply limit is raised to 2,048 tokens. 13 new tests; 65 assistant tests pass.
- **Greeting card ask bar** (frontend). `GreetingAskBar` with rotating example questions sends a question to the assistant as a new chat, through `assistant-bus.ts` (one shared status request and an ask event).
- **Shop banner slider and superadmin Banners tab:** shipped. The banners are live in the API but not yet on the site (8.4).
- **This plan**, researched by the junior designer subagents (data, superadmin UI, shop).

### Not yet done

**Superadmin Assistant Management & Analytics** (sections 4–7):

- [ ] Phase 1 telemetry on `AIMessage`:
  - [ ] `latency_ms`, `model_ms`
  - [ ] `fallback_used` and the Gemini attempts
  - [ ] `unanswered`, `topic`, `redaction_hits`, `rounds`
- [ ] Phase 1 failure and event logging:
  - [ ] `AIEvent` table for rate-limit, budget and disabled refusals
  - [ ] `AIInsightEvent` for insights shown, clicked and dismissed
- [ ] Phase 1 indexes on `AIToolCall(created_at)` and `AIMessage(role, created_at)`
- [ ] Phase 1 retention purge task
- [ ] Phase 2 public-schema `AIUsageDaily` rollup, with an hourly Celery task using `run_across_schemas`
- [ ] Phase 2 cost price table
- [ ] Phase 2 superadmin endpoints `/superadmin/assistant/...`
- [ ] Phase 3 move the superadmin kit (`tenants/[id]/components/kit.tsx`) to a shared folder
- [ ] Phase 3 Assistant nav item
- [ ] Phase 3 Overview and Tenants tabs
- [ ] Phase 3 tenant detail Assistant tab
- [ ] Phase 4 Quality tab
- [ ] Phase 4 Controls tab:
  - [ ] kill switch moved from env to the DB
  - [ ] per-tenant on/off switch
  - [ ] per-tenant budget and rate overrides on `GlobalSystemSettings`
  - [ ] `SuperAdminActivityLog` entries for every change
- [ ] Owner decisions (section 10): cost prices, paid add-on or not, superadmin content access, retention period

**Shop:**

- [ ] **Phase 0: production frontend not reading the shop API (8.4).** Run the diagnostic and fix the container's API URL, network or timeout. This also makes the banners and catalogue edits appear.
- [ ] Phase 5 shop assistant v1:
  - [ ] upgrade the "Shop Support" pill
  - [ ] `app/internal-api/shop-chat/route.ts` with catalogue retrieval
  - [ ] product cards rendered from data
  - [ ] add to cart, checkout and WhatsApp handoffs
  - [ ] "Ask about this product" on product pages
  - [ ] no-results entry point
  - [ ] chips from live categories
  - [ ] hidden on `/shop/admin`
- [ ] Phase 6 `ShopAssistantDaily` metrics and a Shop tab in the superadmin Assistant area
- [ ] Fix the existing Shop Support widget: hard-coded WhatsApp number (should use the `whatsapp_number` setting) and the `text-whiteshadow-xl` class typo
- [ ] Write the shop policies the assistant will quote: delivery fees and times by region, returns window, warranty terms; later compatibility notes, bulk and quote pricing, and VAT
- [ ] Move the shop Toaster away from bottom-right before the assistant pill lands there
