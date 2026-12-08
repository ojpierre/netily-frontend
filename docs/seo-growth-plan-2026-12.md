# netily.co.ke search growth plan (December 2026)

Source: Google Search Console exports for web search, pulled 8 December 2026, covering the last 24 hours, 7 days, 28 days and 3 months. Every figure below comes from those files.

## 1. Where we stand

| Window | Clicks | Impressions | CTR |
|---|---|---|---|
| 3 months | 226 | 9,708 | 2.3% |
| 28 days | 70 | 3,627 | 1.9% |
| 7 days | 28 | 1,080 | 2.6% |

- **The homepage carries the site.** It brought 146 of 226 clicks, and its CTR rose from 3.7% (3 months) to 8.4% (7 days).
- **Kenya is the market that converts:** 190 clicks at position 7.2. Uganda showed us 517 times but we rank at 20.7, so it brought 6 clicks. The US showed us 677 times at position 23 and brought 3 clicks.
- **Mobile converts better than desktop:** 2.6% CTR at position 9.2, against desktop's 2.1% at position 12.9.

### The falling average position is mostly not a ranking loss

The weekly average position slid from about 8 to about 16 in the last three weeks. The cause is one blog post. *TR-069 CPE management for growing ISPs* started collecting TR-069 searches at position 39 (1,678 impressions, 9 clicks), and those impressions drag the average down. Core billing searches moved far less:

| Group (3 months → last 7 days) | Impressions/day | Avg position | Clicks |
|---|---|---|---|
| Core "ISP / hotspot / WiFi billing" searches | 20 → 22 | 11.6 → 15.3 | 39 in 3 months |
| TR-069 / CPE (informational) | 10 → 17 | 26 → 39 | 0 |
| Iterative Billing (competitor brand) | 11 → 12 (peaked at 18 over 28 days) | 5.1 → 3.5 | 3 |
| Netily brand | 5 → 8 | 3.3 | 11 |
| Shop / hardware | 1 → 9 | 13–15 | 0 |

Core billing searches did slip 3–4 places, so they still need work (section 4).

## 2. Iterative Billing: the biggest non-brand opportunity

"iterative billing system" (727 impressions) and "iterative billing" (297) are our two largest non-brand queries. They reached 1,024 impressions in 3 months, more than every core billing query combined except "isp billing system". Demand peaked over the last 28 days.

We already rank on page 1 (position 3.5 this week) with `/alternatives/iterative-billing`, but CTR was **0.3%**. A page at that position should earn 5–8%. The old page lost the click because:
- the title and description repeated the competitor's name and gave no reason to choose us over their own result;
- the page never compared anything with Iterative;
- it showed visitors a box of "search terms this page supports";
- its main call to action spoke to us ("turn comparison traffic into qualified ISP leads"), not to the ISP reading it.

**What changed (this commit)**

1. **A dedicated page** at the same URL, so the ranking is kept, with:
   - a title and description that promise something a searcher can't get on Iterative's own site: both bills worked out for 20 to 1,000 customers;
   - an at-a-glance table, a price table by subscriber count, six questions to ask any vendor (each one something Internetily does), an honest "choose Iterative if", four switching steps, and an FAQ with FAQPage schema.
2. **One source of truth** for every Iterative figure, with its check date: `lib/competitors/iterative.ts`. Netily prices come from `PRICING` in `lib/sales-assistant-knowledge.ts`, so the comparison updates itself when our prices change.
3. **Shared alternatives template cleaned up:** the keyword-chip box is gone, the calls to action now speak to the ISP, and the related links show real headings.

### The uncomfortable fact: price

From Iterative's published Kenya pricing (effective 1 October 2026; their site blocks automated checks, so re-confirm by hand):

| PPPoE customers | Iterative | Internetily | Cheaper |
|---|---|---|---|
| 20 | KSh 1,000 | KSh 500 | Internetily by 500 |
| 40 | KSh 1,000 | KSh 1,000 | Same |
| 100 | KSh 1,500 | KSh 2,500 | Iterative by 1,000 |
| 250 | KSh 3,750 | KSh 6,250 | Iterative by 2,500 |
| 500 | KSh 5,000 | KSh 12,500 | Iterative by 7,500 |
| 1,000 | KSh 10,000 | KSh 25,000 | Iterative by 15,000 |

Hotspot fees: Iterative takes 2% capped at KSh 3,000; we take 3% with no cap.

The page states this openly. ISPs compare prices themselves, and a page that hides it loses trust and rankings. SEO alone can't win the buyers who decide on price per head above 40 subscribers. **The strongest move against Iterative is commercial, and it's your decision.** Options, cheapest first:

- **A cap that matches theirs:** for example KSh 5,000 up to 500 customers. This removes their only clear advantage on the page.
- **A switching offer for Iterative customers:** for example the first month free, plus a done-for-you import. This is easy to promote on the page and in WhatsApp groups.
- **Matching their 3-day trial** (ours is 2 days). The trial is the first thing people compare.

When a decision is made, change `PRICING`. The comparison table, FAQ and copy update themselves.

## 3. Other competitors searchers type

| Query | Impressions (3 months) | Position | Page we have |
|---|---|---|---|
| jaem billing system | 172 | 8.3 | none |
| netpay billing system | 19 | 22.6 | none |
| alternatives to splynx, sonar and powercode for kenyan isps | 13 | 2.1 | /compare/splynx |
| centipid billing (incl. "does centipid billing support tr-069") | 10 | 7–44 | hidden checklist |
| bitwave, wavecore, nochwired, lipanet, speedlan | 1–5 each | varies | none or hidden |

**Next:** build a Jaem page with the same structure and research standard as the Iterative page. Research Jaem's published pricing and features first, then add `lib/competitors/jaem.ts`. Six of the seven `/alternatives` entries are hidden and set to noindex. Make each one a real comparison when you have verifiable facts, or leave it hidden.

## 4. Fixes ranked by expected return

### A. Page 1, but searchers don't click (snippet work, about an hour each)

| Query | Impressions | Position | Clicks |
|---|---|---|---|
| billing system for internet service provider | 36 | 3.4 | 0 |
| billing systems in kenya | 29 | 4.6 | 0 |
| isp billing software mikrotik | 22 | 6.2 | 0 |
| best isp billing system in kenya | 30 | 6.4 | 0 |
| mikrotik billing system | 24 | 6.7 | 0 |
| olt management | 23 | 7.0 | 0 |
| hotspot kenya | 45 | 7.5 | 0 |
| internet billing system | 25 | 7.6 | 0 |

Find the page that ranks for each one (Search Console → Queries → filter by query → Pages tab). Then rewrite its title and description to answer the query with a fact: price, M-Pesa auto-reconnect, MikroTik in one script, the free trial. Two examples:
- **Generic listing:** "ISP Billing Software Kenya | Netily".
- **Specific:** "ISP Billing System for MikroTik: M-Pesa Pays, Customer Reconnects".

The specific version earns the click.

### B. Page 2: one push from page 1

| Query | Impressions | Position |
|---|---|---|
| hotspot billing system / software | 95 | 11.4–11.8 |
| wifi billing system (kenya) | 91 | 15.3–15.4 |
| isp billing software | 56 | 18.0 |
| wisp billing system (with mpesa) | 50 | 13.6–18.8 |
| isp kenya billing system | 26 | 12.9 |
| free isp billing software | 26 | 11.0 |

- **`/solutions/hotspot-billing-software-kenya`** (982 impressions, position 13.7): add a pricing worked example, a "set up in an afternoon" walkthrough with screenshots, an FAQ, and links from the homepage and the hotspot feature page.
- **"WiFi billing system":** we have no page for that exact phrase. Add a section or page that uses it, since many small hotspot owners search "WiFi" rather than "hotspot".
- **WISP:** add a solutions page for WISPs: point-to-multipoint, PPPoE over wireless, M-Pesa.

### C. Free and price searches (about 120 impressions)

"free isp billing software", "free isp radius billing software", "isp billing system open source" and "wifi billing system price" all have no matching page. Write one honest guide: *Free ISP billing software: what free costs you.* Cover FreeRADIUS and open-source options and the hidden costs (server, M-Pesa integration, support). Put Internetily's KSh 500 minimum and free trial last. Link it from the pricing page.

### D. TR-069: stop the post competing with the feature page

The blog post gets TR-069 impressions at position 39 with no clicks. `/features/tr069-device-management` already answers "What is TR-069?" and has the FAQ. Two pages are competing for the same searches and both lose.
- Make the feature page the TR-069 page: an H1 that uses "TR-069 ACS", the FAQ near the top, and a short "TR-069 vs TR-369" section.
- Change the blog post to target "how to set up TR-069 on MikroTik or Huawei", a query that already appears. Link it to the feature page with the anchor text "TR-069 ACS for ISPs".
- "satellite cpe provisioning" (331 impressions, position 17) matches the TR-069 post. Add a section on provisioning Starlink-backed sites.

### E. Uganda: real demand we're not capturing

About 120 impressions in 3 months at positions 18–34:
- "best hotspot billing system uganda"
- "wifi billing system uganda"
- "mobile money wifi billing uganda"
- "radius billing system uganda"

We support MTN MoMo and Airtel Money in Uganda through iotec.

`/solutions/isp-billing-software-uganda` ranks at 20.4. Strengthen it:
- **Title and H1:** the title should lead with "Hotspot and WiFi billing with MTN MoMo and Airtel Money"; repeat the same phrase in the H1.
- **Prices:** show them in UGX.
- **Proof:** a Uganda case study as soon as you have one.
- **Ugandan routers:** add an FAQ about routers common in Uganda.

Tanzania already ranks at 2.6 for an M-Pesa, Airtel Money and Tigo Pesa question, so that answer works. Copy its pattern.

### F. Shop pages are starting to show (1 → 9 impressions a day)

- **Generic titles for new products:** product pages take their title and description from the bundled catalogue only (`app/shop/product/[id]/page.tsx`). Products added in the console get a generic title. Fetch the title and description from the API in `generateMetadata`.
- **Product schema:** add Product structured data (name, image, price in KES, availability). Google already shows us in "product snippets" (72 impressions).
- **Price searches:** people search "starlink mini price", "adss 12 core price in kenya", "xpon router price in kenya" and "huawei xpon router price". Put "price in Kenya" plus the KES figure in the product titles.

## 5. AI answers (GEO / AEO)

Some queries read like prompts sent to AI assistants, and we rank in the top 3 for many of them:
- "which isp billing system supports m-pesa, airtel money and tigo pesa in tanzania?" (position 2.6)
- "alternatives to splynx, sonar and powercode for kenyan isps" (position 2.1)
- "billing platform for isps with multiple branches and staff role permissions" (position 3.3)

Assistants quote pages that state a fact in one sentence. Keep doing three things:
- open every page with a one-sentence answer;
- keep FAQ blocks on feature and comparison pages;
- name concrete facts: payment methods, prices, router brands.

The new Iterative page follows this pattern.

## 6. Measuring it

- **Iterative page:**
  - **Watch:** "iterative billing system" CTR in Search Console. Target 4% or better within 4 weeks, from 0.3% today. Track the clicks that reach the contact form.
  - **Check:** the page in Google's Rich Results Test to confirm the FAQPage schema.
- **Every quarter:** re-check Iterative's prices and update `checkedOn` in `lib/competitors/iterative.ts`.
- **Every month:** re-export the four date windows and compare the groups in section 1.
- **Reading position:** read average position by query group, never site-wide. The TR-069 effect will keep distorting the overall number.
