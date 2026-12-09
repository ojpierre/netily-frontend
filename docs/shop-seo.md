# Shop SEO, GEO and AEO

How the shop gets found in Google, Google Shopping and AI assistants, and what to fill in when you add a product. Everything is generated from the live shop API. Nobody writes SEO copy by hand, and nothing needs a deploy when products change.

## What is generated, and where

| URL | What it is | Source |
|---|---|---|
| `/shop/product/<slug>` | Product page, rendered on the server: title, description, product, breadcrumb and FAQ schema, plus a visible "Questions about…" section | `app/shop/product/[id]/page.tsx` |
| `/shop/category/<slug>` | Category hub: price answer, brands, product grid, price list, FAQ | `app/shop/category/[slug]/page.tsx` |
| `/shop/brand/<slug>` | Brand hub. Created automatically once a brand has **2 or more** live products | `app/shop/brand/[slug]/page.tsx` |
| `/shop`, `/shop/catalog` | Seeded with real products on the server. Store schema on `/shop` | `app/shop/page.tsx`, `app/shop/catalog/page.tsx` |
| `/sitemap.xml` | Every product, category and brand page, with last-edited dates and images | `app/sitemap.ts` |
| `/shop/merchant-feed.xml` | Google Merchant Center feed for free Shopping listings | `app/shop/merchant-feed.xml/route.ts` |
| `/shop/llms.txt` | Plain-text price list for AI assistants | `app/shop/llms.txt/route.ts` |

The shared logic lives in two files:
- `shop-ui/lib/shop-server.ts` fetches data on the server, cached for 10 minutes.
- `shop-ui/lib/shop-seo.ts` builds every title, description, answer and schema object.

**Freshness.** Pages rebuild in the background at most every 10 minutes, so a price or stock edit in the shop admin reaches search pages within 10 minutes.

**When the API is down.** If the API is down or the shop is empty, pages fall back to the starter catalogue (`featured-catalog.ts`). The Merchant feed is the exception: it goes empty, because it must never publish unconfirmed prices.

## Rules the generator follows

- **Facts only.** Every answer states only what the product data says. Stock levels, delivery times and return windows are never invented.
- **Free delivery is never assumed.** A delivery fee of 0 in shop settings means "confirmed at dispatch". Shipping goes into the schema and the feed only when a fee or a free-delivery threshold is set.
- **Same text in schema and page.** The FAQ shown on the page and the FAQ in the schema are the same text.
- **Answer first.** The price or the yes/no comes in the first sentence, so Google snippets and AI assistants can quote it whole.
- **No competing filter URLs.** Filtered catalogue URLs point search engines at the matching category or brand page (canonical), so they don't compete with it.
- **No placeholder brands.** Brands like "Generic" or "OEM" never get a brand page.

## Adding a product that ranks

The product editor in the superadmin shop has a **Search readiness** panel. It shows the Google result exactly as the live page will produce it, plus a checklist:

1. **Brand.** It's needed for Google Shopping, and it creates the brand page.
2. **Summary, 40 to 200 characters.** Say what it is and who it's for. This becomes the Google description.
3. **Description, 120+ characters.**
4. **3+ key features.**
5. **3+ specifications.** AI assistants quote spec tables when comparing models. As of December 2026, 41 of 55 products have fewer than 3.
6. **A photo of the actual product.**
7. **Warranty.**

The weakest live listing in December 2026 is `mikrotik-ccr2004-16g-2s`, which has no brand, summary, features, specs or own photo.

## One-off setup outside the code

- **Google Merchant Center.** Create an account for netily.co.ke and add `https://netily.co.ke/shop/merchant-feed.xml` as a daily scheduled fetch. Products then show in free Shopping listings. Set shipping and returns in the account too, because the feed leaves them out when they're unknown.
- **Search Console.** Resubmit `sitemap-index.xml`. Then use URL Inspection on one category page and one product page to request indexing.
- **Returns policy.** If you can commit to a return window (for example 7 days, unopened), add it to the policy. Google then shows return information on product results.
- **Cloudflare AI bots.** The Cloudflare-managed robots.txt blocks AI *training* crawlers (GPTBot, ClaudeBot, Google-Extended). It doesn't block the crawlers that fetch pages to answer questions (OAI-SearchBot, ChatGPT-User, PerplexityBot), so the shop can still appear in AI answers. Leave it unless you also want to be used for training.
