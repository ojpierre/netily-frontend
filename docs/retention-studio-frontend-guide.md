# Retention Studio: frontend guide for backend developers

This guide covers how the Retention Studio frontend is built, how it talks to the backend, and what is still missing.

**Status (7 December 2026)**

| Part | Status |
|---|---|
| Tenant Retention Hub (`/admin/retention`) | **Live.** Loads real customers from `apps/retention` (`/api/v1/retention/`). Chase list, notes, SMS/email, gifts, campaigns and playbook switches all call the API. |
| Platform Retention Studio (`/superadmin/retention`) | **Not working.** The page still passes the platform demo builder, but the shared store now ignores it and calls the *tenant* API (see [Known gaps](#7-known-gaps)). |

## 1. What it is

One workspace, two audiences:

| | Tenant (ISP admin) | Platform (Netily superadmin) |
|---|---|---|
| Route | `/admin/retention` | `/superadmin/retention` |
| "Members" are | the ISP's own customers | ISPs (tenants) paying for Netily |
| Who can open it | `ENGAGEMENT_ROLES` in [lib/rbac.ts](../lib/rbac.ts); the backend enforces `IsAdminOrStaff` | superadmins |

Both routes render [RetentionStudio](../components/retention/retention-studio.tsx). The page has a KPI strip and four tabs:

1. **Segments.** A rail of groups (Expired, Expiring soon, At risk, and so on). Selecting one shows why the group matters, the recommended action, and a filterable, sortable list with bulk actions: gift, message, add to chase list, export CSV.
2. **Pipeline.** A drag-and-drop chase board with columns To contact, Contacted, Promised, Won and Lost. Each card has an owner, a goal, a due date and a call log.
3. **Campaigns.** Bulk campaigns, with sent, responded, renewed, revenue recovered, cost and ROI.
4. **Playbooks.** Automations with on/off switches.

Clicking a member opens a side sheet: score and reasons, payments, tags, chase status, and an activity timeline with notes.

## 2. File map

```
app/admin/retention/page.tsx          tenant entry
app/superadmin/retention/page.tsx     platform entry (see Known gaps)

lib/retention/
  types.ts                 all data shapes: the contract between UI and API
  api.ts                   retentionRequest(): adminApi.rawRequest under /retention/ (tenant JWT)
  use-retention-store.ts   loads the dataset and implements every action against the API
  format.ts                money/date helpers, merge fields, SMS segment count, gift cost, CSV
  demo-tenant.ts           tenant config: segments, gifts, templates, labels (copy, not data)
  demo-platform.ts         platform config + demo dataset (still used for its config)
  demo-utils.ts            seeded demo generator (only the platform demo uses it now)

components/retention/
  retention-studio.tsx     shell: header, period switch, tabs, dialogs, load-error banner
  kpi-strip.tsx, segment-rail.tsx, member-list.tsx, detail-sheet.tsx,
  gift-dialog.tsx, message-dialog.tsx, chase-dialogs.tsx, chase-board.tsx,
  campaigns.tsx, playbooks.tsx, parts.tsx
```

Backend: `ISP_NEW/apps/retention/` (`models.py`, `views.py`, `urls.py`), mounted at `retention/` in `config/urls.py`.

## 3. How data flows

```
page.tsx ─► useRetentionStore ─► GET /retention/dataset/
                │                    returns members, chase, campaigns, playbooks,
                │                    activity, periodStats, staff
                │                    config = page's static config + staff from the API
                └─ actions ─► POST/PATCH/DELETE under /retention/ ─► update state from the response
```

If the dataset request fails, the store shows a red banner with the error and an empty workspace. It never falls back to demo data.

These are computed in the browser from the loaded members, so the API does not send them:
- segment counts and totals
- the "At risk" and "Expired in period" KPI counts
- search, filters and sorting
- CSV export
- the cost previews in the dialogs

## 4. The dataset (`GET /retention/dataset/`)

The response is **camelCase** and matches [types.ts](../lib/retention/types.ts) directly; there is no mapping layer. Member rows are built in `views._member()`. The current rules:

| Field | Current backend rule |
|---|---|
| `expiryDays` | from the customer's RADIUS credential `expiration_date` |
| `segments` | `expired` (lapsed), `expiring` (0–7 days), `at_risk` (churn risk ≥ 45), `top` (has renewals), `high_value` (monthly value ≥ KES 3,000), `new` (tenure under a month), `winbacks` (paid again after a lapse, from subscription history) |
| `churnRisk`, `loyalty` | rule-based scores, 0–100; `loyalty` grows with tenure and payment count |
| `stat`, `statTrendPct` | **always 0**: usage is not wired in yet |
| `tags` | the customer status |
| `periodStats` | `retentionRate` = active members ÷ all members. `winbacks` and `recovered` come from real payments in the period. **Sparklines other than win-backs are all zeros**, and `retentionDelta` is 0. |

A member can be in several segments. Changing a rule means editing `_member()` only.

## 5. Endpoints

All are under `/api/v1/retention/`, in the tenant schema, and need `IsAuthenticated + IsAdminOrStaff`.

| Store function | Method and path | Body | Response | Effect |
|---|---|---|---|---|
| initial load | `GET dataset/` | | dataset + `staff` | read only |
| `addToChase` | `POST chase/` | `{memberIds, ownerId, goal, due, note}` | `{added, skipped, items}` | one open item per customer (database constraint `uniq_open_retention_chase`) |
| `moveChase` | `PATCH chase/{id}/` | `{status}` | item | appends to the log |
| `logNote` | `PATCH chase/{id}/` | `{note}` | item | |
| `removeChase` | `DELETE chase/{id}/` | | 204 | |
| `addNote` | `POST activity/` | `{memberIds, kind: "note", text}` | `{created}` | timeline entry |
| `gift` | `POST gifts/` | `{memberIds, giftId, amount, note, notify}` | `{count, skipped}` | see below |
| `message` | `POST messages/` | `{channel, subject?, messages: [{memberId, body}]}` | `{count, failed, cost, sentMemberIds}` | real SMS/email, see below |
| `createCampaign` | `POST campaigns/` | name, segment, channel, offer, body, scheduleAt, audience, cost | campaign | **record only, see Known gaps** |
| `togglePlaybook` | `PATCH playbooks/{key}/` | `{enabled}` | `{id, enabled}` | **switch only, see Known gaps** |

### Gifts (`POST gifts/`)

| `giftId` | What the backend does | Limits |
|---|---|---|
| `free_days` | Extends the RADIUS credential `expiration_date` by N days, from today if already lapsed. Customers without a credential are skipped. | 1–30 |
| `discount_pct` | Adds N% of the latest service's monthly price to `prepaid_credit` | 1–50 |
| `discount_kes` | Adds KES N to `prepaid_credit` | 1–2,000 |
| anything else | **400 "Invalid gift payload"** | |

- Up to 500 members per request, applied in one database transaction.
- Every gift writes a `RetentionActivity` row.
- `notify` is accepted but **no SMS is sent** for gifts.

### Messages (`POST messages/`)

- Merge fields such as `{first_name}` are filled in **in the browser**. The API receives the final text for each member.
- At most 100 messages per request.
- A customer is skipped (counted in `failed`) unless `receive_promotions` is on, plus `receive_sms` or `receive_email` for the chosen channel.
- SMS goes through the tenant's `GatewayDispatcher` and is logged as an `SMSMessage` of type `bulk`. The real provider cost comes back in `cost`.
- Email uses Django `send_mail`.
- Scheduling is blocked in the store with a clear error ("not enabled yet").

## 6. Backend models

| Model | Purpose |
|---|---|
| `ChaseItem` | chase-board card: customer, status, goal, owner, due, note, value, `log` (JSON), `last_touch_at` |
| `RetentionActivity` | timeline entries: gift, sms, email, chase, note, campaign |
| `RetentionCampaign` | campaign records and their counters |
| `RetentionPlaybook` | on/off state per playbook `key` |

## 7. Known gaps

These are listed in rough order of impact. Each is a small, self-contained piece of work.

1. **The superadmin Retention Studio is broken.**
   - `useRetentionStore` ignores its `build` argument and always calls the tenant API through `adminApi`.
   - `/superadmin/retention` therefore requests tenant data with no tenant session and shows the error banner.
   - Fix: give the store a data-source option. Either keep the platform page on `buildPlatformDataset` until a platform API exists, or build `/api/v1/superadmin/retention/` with the same response shapes, using tenants and `CompanySubscription` as members.
2. **Campaigns are saved but never sent.**
   - `POST campaigns/` only creates a row, and sets `sent = audience` when not scheduled, so the Campaigns tab reports messages that were never delivered.
   - Fix: dispatch through the same path as `messages/`, ideally as a Celery task. Set `sent` from real results; `responded`, `renewed` and `recovered` need an attribution rule, such as paid within 7 days of the send.
3. **Playbooks only store a switch.** Nothing runs them. They need a daily Celery beat task per `key`.
4. **The "Loyalty points" gift is offered but rejected.**
   - [demo-tenant.ts](../lib/retention/demo-tenant.ts) lists `loyalty_points`, but the API accepts only the three gifts above, so choosing it fails with a 400.
   - Either award points through `apps/loyalty` or remove the option.
5. **Gift `notify` sends nothing.** Either send the gift SMS or hide the "Notify" switch.
6. **Usage and trend figures are placeholders.** `stat`, `statTrendPct`, most sparklines and `retentionDelta` are zeros. They need RADIUS accounting and historical snapshots.

## 8. Changing things safely

| If you change… | Also update |
|---|---|
| a member field | `views._member()` and `Member` in `types.ts` |
| segment rules | `views._member()` only; the copy for each segment is in `demo-tenant.ts` |
| gift types or limits | `gift_collection` and the `gifts` list (presets, `max`) in `demo-tenant.ts` |
| playbook keys | `playbook_detail`'s allowed set and the dataset's playbook list |
| request or response shapes | the matching call in `use-retention-store.ts` |
