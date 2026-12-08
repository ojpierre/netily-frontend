# Netily Shop: frontend guide for backend developers

This guide covers how the shop frontend is built today, on the customer side and the superadmin side, which backend endpoints each screen calls, and which screens are still preview-only.

It replaces the older [shop-frontend-backend-outline.md](shop-frontend-backend-outline.md). That file describes an earlier stage, when products and offers were kept in browser storage, and is out of date.

## 1. At a glance

| Area | Status | Data source |
|---|---|---|
| Storefront, catalog, product pages | **Live** | public `/api/v1/shop/` endpoints. A bundled starter catalogue is shown only when the API is unreachable or empty. |
| Cart | **Live** (browser only, by design) | `localStorage` |
| Checkout with M-Pesa STK, status polling, payment retry | **Live** | `/shop/checkout/`, `/shop/orders/{ref}/`, `/shop/orders/{ref}/pay/` |
| Order tracking page | **Live** | `/shop/orders/{ref}/?token=` |
| Superadmin shop console (overview, products, categories, orders, storefront settings) | **Live** | `/shop/admin/*`, superadmin JWT |
| Customer login / register | Preview only | stores a flag in `localStorage`. Nothing checks it, because checkout is guest checkout. |
| Customer account pages (profile, orders, addresses, quotes, warranty, support, settings) | Preview only | mock data and `localStorage` through `django-api.ts` |
| Support chat bubble | Hands off to WhatsApp | opens `wa.me` with the typed message |

All API paths below are relative to `NEXT_PUBLIC_API_URL`, which defaults to `/api/v1`. On the backend, the routes are `ISP_NEW/apps/shop/urls.py`, mounted at `shop/`.

## 2. Folder layout

The shop has its own UI kit and theme, separate from the ISP admin app:

```
app/shop/                      Next.js routes (customer side)
  layout.tsx                   shop theme (light only), fonts, CartProvider, support chat, toaster
  page.tsx                     /shop            storefront home
  catalog/page.tsx             /shop/catalog    browse + filter
  product/[id]/page.tsx        /shop/product/{slug}
  checkout/page.tsx            /shop/checkout   2 steps + M-Pesa
  track/page.tsx               /shop/track?ref=&token=
  login/, register/            preview auth screens
  account/*                    preview account area (index redirects to /profile)
  heritage/, how-to-order/, policies/[slug]/   static content pages
  admin/page.tsx               /shop/admin → redirects to /superadmin/shop

app/superadmin/shop/page.tsx   /superadmin/shop: the real shop console, inside the superadmin shell

shop-ui/
  lib/
    shop-api.ts                PUBLIC API client + response types (start here for the customer side)
    products.ts                Product type + normalizeProduct() (API → UI shape)
    use-shop-catalog.ts        loads products, categories and settings; handles the fallback
    use-shop-settings.ts       storefront settings, fetched once per page load and shared
    cart-context.tsx           cart state, saved in localStorage
    featured-catalog.ts        bundled starter catalogue (fallback only)
    shop-helpers.ts            availability, sale %, category links, WhatsApp link
    currency.ts                formatShopMoney()
    django-api.ts              PREVIEW client for account pages (mock mode by default)
  components/
    navigation.tsx, premium-footer.tsx, mini-cart.tsx, shop-support-chat.tsx
    shop-storefront.tsx        home page sections
    hero-section.tsx           hero, driven by storefront settings
    shop-catalog-experience.tsx  catalog filters, sort, grid
    product-page-client.tsx    product detail, add to cart, related products
    product-card.tsx, product-art.tsx, category-grid.tsx, shop-faq.tsx ...
    shop-management.tsx        SUPERADMIN console shell (tabs + data loading)
    shop-admin/
      api.ts                   ShopAdminApi interface + implementation (start here for admin)
      types.ts                 admin types, order status rules, validation helpers
      overview-tab.tsx, products-tab.tsx, product-editor.tsx,
      categories-tab.tsx, orders-tab.tsx, settings-tab.tsx, ui.tsx
```

## 3. Customer side

### 3.1 Pages and the calls they make

| Route | What the customer sees | API calls |
|---|---|---|
| `/shop` | Hero (from settings), "why buy here" strip, categories, featured products, a deals rail, shop-by-project, shop-by-brand, Netily billing promo, FAQ | `GET products/?page_size=200`, `GET categories/`, `GET settings/` |
| `/shop/catalog` | Search, category, brand, price range, on-sale filter, sort | same three calls, then filtering in the browser |
| `/shop/product/{slug}` | Gallery, price and saving, stock, variant pickers, key features, spec table, "In the box", warranty, related products | `GET products/{slug}/`, `GET products/{slug}/related/?limit=4` |
| `/shop/checkout` | Step 1 shipping details, step 2 M-Pesa payment, then success | `POST checkout/`, then a polling loop on `GET orders/{ref}/?token=`; `POST orders/{ref}/pay/` to retry |
| `/shop/track?ref=&token=` | Order status and items | `GET orders/{ref}/?token=` every 5 s |

**Catalog URL parameters.**
- `/shop/catalog` reads `cat`, `brand`, `q`, `sale=1`, `min`, `max` and `sort` (`featured`, `price-asc`, `price-desc`, `name`).
- These are frontend parameters. Filtering happens in the browser on the loaded list.
- **Limit:** the catalog loads at most 200 products, the API's page cap. Past 200 active products, the catalog must move to the server-side parameters the API already supports: `category`, `brand`, `search`, `featured`, `trending`, `on_sale`, `in_stock`, `ordering`, `page`.

**Product page SEO.** `/shop/product/[id]` builds its `<title>` and description at build time from the bundled catalogue only. A product added in the console gets a generic title until it is also added to the bundled catalogue, or until the metadata is fetched from the API.

### 3.2 The product shape

The **public** product endpoints return **camelCase**: the backend `ProductSerializer` does this on purpose, to match [products.ts](../shop-ui/lib/products.ts).

`normalizeProduct()` then fills in safe defaults:
- `hoverImage` falls back to `image`;
- the short description comes from `summary`, or else the first 160 characters of `longDescription`;
- `sizes` and `colors` default to empty lists.

Where the content-list fields appear on the product page:

| API field | Shown as |
|---|---|
| `details[]` | "Key features" bullets |
| `specsSheet{}` | specification table |
| `materials[]` | "In the box" |
| `care[]` | extra lines under "Warranty and support" |
| `sizes[]`, `colors[]` | variant pickers. The chosen values are sent at checkout as `selected_storage` and `selected_color`. |

**Admin endpoints use snake_case** (`compare_at_price`, `specs_sheet`, `stock_quantity` and so on). See section 4.4.

### 3.3 Fallback catalogue

[use-shop-catalog.ts](../shop-ui/lib/use-shop-catalog.ts) shows the bundled [featured-catalog.ts](../shop-ui/lib/featured-catalog.ts) **only** in two cases:
- the products request fails, or
- the API returns zero products.

The fallback is never merged with live data, so a product the superadmin hides or deletes cannot come back from it.

`featured-catalog.ts` is generated from `ISP_NEW/apps/shop/data/catalog.json`, the same file the import loads (section 4.7). Keep them in step if that JSON changes.

**The fallback cannot be edited.** It is a file in the frontend, so the superadmin console can't change it. To manage these products, import them into the database once (section 4.7); from then on the storefront serves the database and the fallback is never used.

On a product page, if the slug returns 404 but exists in the bundled catalogue, the page shows the bundled product only when the live shop has no products at all. Otherwise a 404 is a real 404.

### 3.4 Cart

| | |
|---|---|
| Implementation | [cart-context.tsx](../shop-ui/lib/cart-context.tsx). It lives only in the browser; there is no server cart. |
| Storage key | `netily_shop_cart_v2` in `localStorage` |
| Line identity | product slug + `selectedStorage` + `selectedColor`. The same product in two colours is two lines. |
| Quantity cap | 1000 per line. The server validates stock at checkout. |

### 3.5 Checkout and payment flow

```
Shipping form ──► POST /shop/checkout/
                    body: contact + address + payment_method:"mpesa" + mpesa_phone
                          + items[{product_id (slug), quantity, selected_storage, selected_color}]
                  ◄── {reference, tracking_token, total, amount_kes, payment:{initiated, message}}
                  (frontend saves {reference, token} in sessionStorage "netily_shop_pending_order",
                   so a page refresh resumes waiting instead of creating a second order)

Waiting for PIN ─► poll GET /shop/orders/{ref}/?token=…   first after 2.5 s, then every 3 s
                    payment_status "paid"                    → clear cart + pending key, show success
                    payment_status "failed" / expired / cancelled → show reason + "Try again"
                    no answer after 3 minutes                → "delayed" state. Never marked failed,
                                                               because the callback may be late; the
                                                               customer gets a tracking link.

Try again ──────► POST /shop/orders/{ref}/pay/  {token, phone}  → new STK push
```

Settings that affect checkout:
- If `allow_checkout` is `false`, a banner shows `checkout_notice` and the pay buttons are disabled. The server must still reject the checkout.

Errors:
- `ShopApiError` turns any DRF error body into one readable message: it uses `detail`, or flattens the field errors. Keep error bodies in the standard DRF shape.
- `CheckoutView` and `OrderPayView` use the `shop_checkout` throttle scope, and `OrderStatusView` uses `shop_status`. The checkout poll makes about 20 requests a minute per open tab, so keep `shop_status` well above that.

Backend jobs the UI relies on (Celery beat, see `config/celery.py`):
- `reconcile_pending_mpesa_orders` every 2 minutes, which is why the "delayed" state can still end in "paid";
- `expire_stale_orders` every 15 minutes, which releases reserved stock.

### 3.6 Preview-only screens

These pages are built but not connected to the backend. Treat them as UI only.

| Screen | How it behaves today | Needed to go live |
|---|---|---|
| `/shop/login`, `/shop/register` | Save `netily_shop_customer_session = "authenticated"` and the email in `localStorage`. Nothing reads them. | A customer identity separate from tenant and superadmin users, then wiring checkout to attach orders to the customer |
| `/shop/account/profile`, `orders`, `addresses` | `djangoApi` in [django-api.ts](../shop-ui/lib/django-api.ts). Mock mode is on unless `NEXT_PUBLIC_USE_MOCK_API=false`, and it reads and writes `localStorage` (`netily_user_profile`, `netily_orders`, `netily_addresses`). | `GET/PATCH auth/user/`, `GET orders/` (the customer's own orders), `GET/POST/PATCH/DELETE addresses/`. Note that `django-api.ts` uses its own base URL variable, `NEXT_PUBLIC_DJANGO_API_URL`, and its own order shape, which differs from the live order API. Align it with `shop-api.ts` when this is built. |
| `/shop/account/quotes`, `warranty`, `support`, `settings` | Static example content | Product decision first |
| Support chat bubble | Opens WhatsApp `wa.me/254100034307` with the message | Nothing, unless an in-app inbox is wanted |

Until customer accounts exist, **the order reference plus the tracking token is the customer's access to their order**. The token is in the confirmation email and on the success screen.

## 4. Superadmin side

### 4.1 Entry point and access

- `/superadmin/shop` renders [ShopManagement](../shop-ui/components/shop-management.tsx) inside the superadmin layout, using the dark theme.
- `/shop/admin` only redirects there. There is no separate shop-staff login in the repo.
- All calls go through `superadminApi` in [lib/superadmin-api.ts](../lib/superadmin-api.ts), with the superadmin's Bearer token. The token is refreshed once and the request retried if it has expired.
- Backend views use `IsAuthenticated + IsSuperAdmin`.

**The console is backend-agnostic.** `ShopManagement` takes an `api` prop that implements the `ShopAdminApi` interface in [shop-admin/api.ts](../shop-ui/components/shop-admin/api.ts). That interface is the full list of what the console needs from the server.

### 4.2 Tabs

| Tab | What it shows | Calls |
|---|---|---|
| **Overview** | KPI tiles (each one clickable and opens a filtered view), recent orders, quick actions, a "Needs attention" list (no photo, low stock) | `GET admin/orders/stats/`, `GET admin/orders/?page_size=6`, plus the product list |
| **Products** | Search, category, live/hidden, missing photo, on sale, low stock (5 or fewer), featured. Quick toggles, duplicate, delete, open the editor. | the product list is loaded once, then filtered in the browser; `PATCH`/`DELETE admin/products/{slug}/` |
| **Categories** | Name, slug, description, image, featured brands (up to 12), display order, visible switch | `GET admin/categories/?page_size=200`, `POST`, `PATCH admin/categories/{id}/`, `DELETE` |
| **Orders** | Server-side search (reference, name, email, phone, receipt), filter by status and payment status, paging. The order detail shows a timeline, items, the customer, status actions and mark-paid. | `GET admin/orders/?page=&page_size=&status=&payment_status=&search=`, `GET admin/orders/{ref}/`, `POST …/status/`, `POST …/mark-paid/` |
| **Storefront** | Store name, announcement bar, hero (eyebrow, title, text, image, 2 buttons), support email / phone / WhatsApp, shipping fee and free-shipping threshold, checkout on/off with a notice | `GET`/`PATCH admin/settings/` |

### 4.3 How the console loads and saves

- **Loading:** `Promise.allSettled` over five calls: products, categories, stats, settings and recent orders. If one fails, the rest still render, and an amber banner names the part that failed, with a "Try again" button.
- **All products:** `fetchAllProducts()` pages through `admin/products/` at `page_size=200`, up to 15 pages (3,000 products), and follows `next`. Keep `next` in the paginated response.
- **Quick edits** (live/hidden, featured and so on) are **optimistic**. The UI changes at once, sends a `PATCH` with only the changed fields, and on error restores the old values with a toast saying "Your change was undone".
- **Validation errors:** the editor shows field errors under each input. Return DRF field errors keyed by the model field name (`{"price": ["…"]}`); `fieldErrorsOf()` reads them directly.

### 4.4 Product editor field map

[product-editor.tsx](../shop-ui/components/shop-admin/product-editor.tsx) sends the admin serializer fields:

| Editor section | Fields |
|---|---|
| Basics | `name`, `slug` (generated from the name until edited by hand), `brand`, `category` (id), `summary`, `long_description` |
| Pricing (KES) | `price`, `compare_at_price` (the crossed-out old price) |
| Inventory | `track_stock`, `stock_quantity` |
| Photos | `image`, `hover_image`. These are URLs returned by the upload endpoint. |
| Key features | `details[]` |
| Specifications | `specs_sheet{}` |
| In the box | `materials[]` |
| Support, warranty and origin | `warranty`, `made_in` |
| Visibility | `is_active`, `is_featured`, `is_trending`, `sort_order` |

Products are addressed by **slug** in URLs, and categories by **id**.

### 4.5 Image upload

- `POST admin/uploads/` as multipart, sent with `XMLHttpRequest` so the UI can show upload progress. It returns `{url}`.
- The frontend accepts JPEG, PNG and WebP up to 5 MB (`IMAGE_TYPES` and `MAX_IMAGE_BYTES` in `shop-admin/types.ts`). Enforce the same on the server.

### 4.6 Order status rules

The frontend copy is `NEXT_STATUS` in `shop-admin/types.ts`. **It must match `ORDER_TRANSITIONS` in `apps/shop/views.py`.**

```
pending_payment ─► cancelled
paid            ─► processing | cancelled
processing      ─► shipped    | cancelled
shipped         ─► delivered
```

- **Mark paid** (`POST …/mark-paid/ {receipt}`) is offered only when the order is unpaid and its status is `pending_payment` or `expired`. It is for an M-Pesa payment that arrived but never reached the callback.
- The **stats** keys the UI reads are `revenue_kes`, `revenue_kes_30d`, `to_fulfil`, `pending` and `failed`. Renaming any of them blanks a tile.

### 4.7 Starter catalogue: making the scraped products editable

The 54 scraped products and 8 categories live in `ISP_NEW/apps/shop/data/catalog.json`. Importing them copies them into the database, where they are ordinary products: editable, hideable and deletable in the console.

| | |
|---|---|
| In the console | A card on the Overview and Products tabs. If the shop is empty, it explains that the storefront is showing the built-in range and offers **Import 54 products**. If some starter products are missing (deleted or added to the file later), a smaller card offers to add them back; it can be dismissed and returns only when the number changes. It hides once everything is imported. |
| API | `GET /shop/admin/catalog/` returns `{products_total, products_in_shop, products_live, products_missing, categories_total, categories_missing, shop_product_count}`. `POST /shop/admin/catalog/` imports what is missing and returns `{result, status}`; `{"dry_run": true}` previews. Superadmins only. |
| Command line | `python manage.py import_shop_catalog [--dry-run] [--overwrite [--prices]]`, the same code (`apps/shop/services/catalog.py`). |
| Safety | Matches products by slug and categories by slug or name. **Never overwrites** an existing product or category, so prices, photos, stock and text edited in the console are kept. Photos are filled in only where a product has none. One transaction, so a failure changes nothing (the API answers 409). New products go live with stock not tracked. |
| Photos | Paths like `/shop-assets/products/catalog/*.webp`, served by this frontend from `public/`. Replace any photo by uploading in the product editor. |

### 4.8 Rules the backend already enforces (keep them)

- **A category that still has products can't be deleted.** The response is 409 with a readable `detail`, which the UI shows as is.
- **Public catalog responses are cached under a version key** (`apps/shop/cache.py`).
  - Saving or deleting a model bumps the version through `apps/shop/signals.py`.
  - Bulk `queryset.update()` and raw SQL skip signals. After those, call `bump_catalog_version()` yourself, as `import_shop_catalog` does, or customers keep seeing stale products.
- **Settings are public.** `GET settings/` is public and drives the hero, footer contacts, shipping text and the checkout switch, so it must never contain secrets.

## 5. Changing things safely

| If you change… | Also update |
|---|---|
| A public product field | `ProductSerializer` (camelCase) **and** `shop-ui/lib/products.ts` `normalizeProduct()` |
| An admin product or category field | `shop-admin/types.ts` and `product-editor.tsx` / `categories-tab.tsx` |
| Order statuses or transitions | `ORDER_TRANSITIONS` (backend), plus `ORDER_STATUSES`, `NEXT_STATUS` and `statusLabel` (frontend) |
| Stats keys | `overview-tab.tsx` and `orders-tab.tsx` |
| Storefront settings fields | `PublicShopSettings` in `shop-api.ts` and `settings-tab.tsx` |
| `apps/shop/data/catalog.json` | regenerate `shop-ui/lib/featured-catalog.ts`, then use the console's import card to add the new products |
