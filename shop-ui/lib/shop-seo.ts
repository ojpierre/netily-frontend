// Titles, descriptions, answers and structured data for shop pages, built from
// live product data. Nothing here is written per product: add a product,
// category or brand in the shop admin and its pages, answers and schema follow.
//
// Rules (see docs/shop-seo.md):
// - Every answer states only what the data says. No invented stock levels,
//   delivery times or return windows.
// - The FAQ text shown on the page is the same text in the FAQPage schema.
// - Answer first: the price or the yes/no comes in the first sentence, so
//   search snippets and AI assistants can quote it whole.
import type { Product } from "./products"
import type { PublicShopSettings, ShopCategory } from "./shop-api"
import { formatShopMoney } from "./currency"
import { availability, isOnSale, shortModel, SITE_URL } from "./shop-helpers"

export const SHOP_NAME = "Internetily Shop"
export const SHOP_URL = `${SITE_URL}/shop`
/** A brand gets its own page once it has this many live products. */
export const MIN_BRAND_PRODUCTS = 2

export interface QA {
  q: string
  a: string
}

export interface Crumb {
  name: string
  path: string
}

// ── Small helpers ───────────────────────────────────────────────────────────

export const absUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`)

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // strip accents left by NFKD
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export const brandSlug = (brand: string) => slugify(brand)
export const categoryPath = (slug: string) => `/shop/category/${slug}`
export const brandPath = (brand: string) => `/shop/brand/${brandSlug(brand)}`
export const productPath = (id: string) => `/shop/product/${id}`

/** "9 December 2026" in Nairobi time. */
export function checkedOn(date = new Date()): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" })
}

const KEEP_CASE = new Set(["starlink", "mikrotik", "ubiquiti", "kenya"])

/** "Routers & Gateways" -> "routers & gateways", keeping Wi-Fi, PoE, OLT, ONT. */
export function lowerLabel(label: string): string {
  return label
    .split(/\s+/)
    .map((w) => (/[A-Z]/.test(w.slice(1)) || KEEP_CASE.has(w.toLowerCase()) ? w : w.toLowerCase()))
    .join(" ")
}

/** Fit "main | Internetily Shop" into 60 characters, dropping the suffix first. */
export function fitTitle(main: string, suffix = ` | ${SHOP_NAME}`, max = 60): string {
  if (main.length + suffix.length <= max) return main + suffix
  return main.length <= max ? main : `${main.slice(0, max - 3).trimEnd()}...`
}

/** Join sentences until the next one would pass max characters. */
export function fitSentences(sentences: (string | false | null | undefined)[], max = 160): string {
  let out = ""
  for (const s of sentences) {
    if (!s) continue
    const next = out ? `${out} ${s}` : s
    if (next.length > max) {
      if (!out) return `${s.slice(0, max - 3).trimEnd()}...`
      continue
    }
    out = next
  }
  return out
}

const firstSentence = (text: string) => (text.match(/^[^.!?]+[.!?]/)?.[0] || text).trim()

const capFirst = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text)

const listOf = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`

export function deliverySentence(settings: PublicShopSettings | null): string {
  const fee = settings?.default_shipping_fee ?? 0
  const free = settings?.free_shipping_threshold ?? null
  if (fee > 0) return `Delivery across Kenya starts at ${formatShopMoney(fee)}${free ? `, and is free on orders of ${formatShopMoney(free)} or more` : ""}.`
  if (free) return `Delivery across Kenya is free on orders of ${formatShopMoney(free)} or more.`
  return "We deliver across Kenya and confirm the delivery cost before dispatch."
}

const PAY_AND_DELIVERY = (settings: PublicShopSettings | null) =>
  `Pay by M-Pesa: place the order and approve the prompt on your phone. The full amount shows before you pay. ${deliverySentence(settings)}`

export function priceSpread(products: Product[]) {
  if (!products.length) return null
  const sorted = [...products].sort((a, b) => a.price - b.price)
  return { cheapest: sorted[0], dearest: sorted[sorted.length - 1] }
}

/** Placeholder brands that should never get a brand page or a brand chip. */
const NOT_A_BRAND = new Set(["generic", "unbranded", "no-brand", "other", "others", "oem", "n-a", "na", "none"])
export const isRealBrand = (brand?: string) => !!brand && !NOT_A_BRAND.has(brandSlug(brand))

export function brandGroups(products: Product[], min = MIN_BRAND_PRODUCTS) {
  const map = new Map<string, Product[]>()
  for (const p of products) {
    if (!isRealBrand(p.brand)) continue
    const key = brandSlug(p.brand as string)
    if (!key) continue
    map.set(key, [...(map.get(key) || []), p])
  }
  return Array.from(map, ([slug, items]) => ({ slug, brand: items[0].brand as string, products: items }))
    .filter((g) => g.products.length >= min)
    .sort((a, b) => b.products.length - a.products.length || a.brand.localeCompare(b.brand))
}

export function productsInCategory(products: Product[], c: ShopCategory) {
  return products.filter((p) => (p.categorySlug ? p.categorySlug === c.slug : p.category === c.name))
}

const money = (p: Product, value = p.price) => formatShopMoney(value, p.currency)

// ── Product pages ───────────────────────────────────────────────────────────

export function productTitle(p: Product): string {
  return fitTitle(`${p.name} Price in Kenya`)
}

export function productDescription(p: Product): string {
  const stock = availability(p)
  const pitch = p.summary || (p.longDescription ? firstSentence(p.longDescription) : "") || p.details[0] || ""
  // Price and pitch first: they earn the click. Later sentences drop out when space runs short.
  return fitSentences([
    `${p.name}: ${money(p)} in Kenya.`,
    pitch && (/[.!?]$/.test(pitch) ? pitch : `${pitch}.`),
    stock.inStock ? "In stock." : "Available to order.",
    isOnSale(p) && `Was ${money(p, p.compareAtPrice as number)}.`,
    "Pay with M-Pesa, delivery across Kenya.",
  ])
}

/** Questions a buyer asks before paying, answered from the product data. */
export function productFaqs(p: Product, settings: PublicShopSettings | null, date = new Date()): QA[] {
  const model = shortModel(p.name, p.brand)
  const stock = availability(p)
  const faqs: QA[] = [
    {
      q: `How much is the ${p.name} in Kenya?`,
      a: `The ${p.name} costs ${money(p)} at ${SHOP_NAME}${isOnSale(p) ? `, down from ${money(p, p.compareAtPrice as number)}` : ""}. Price checked on ${checkedOn(date)}.`,
    },
    {
      q: `Is the ${model} in stock?`,
      a: stock.inStock
        ? "Yes. It is in stock and we prepare it for dispatch once your M-Pesa payment clears."
        : "It is not on the shelf right now, but you can still order it. We confirm the lead time with you before dispatch.",
    },
  ]
  const use = p.summary || (p.longDescription ? firstSentence(p.longDescription) : "")
  if (use) faqs.push({ q: `What is the ${model} used for?`, a: use })
  if (p.details.length >= 2) {
    const features = p.details.slice(0, 5).map((d, i) => {
      const clean = d.replace(/\.$/, "")
      // Lower-case list items after the first, unless the first word is a name or code (RouterOS, 10G, PoE).
      return i === 0 || /^\S*[A-Z0-9]/.test(clean.slice(1)) ? clean : clean[0].toLowerCase() + clean.slice(1)
    })
    faqs.push({ q: `What are the main features of the ${model}?`, a: `${listOf(features)}.` })
  }
  if (p.warranty) {
    faqs.push({
      q: `What warranty does the ${model} come with?`,
      a: `${p.warranty.replace(/\.$/, "")}. Cover follows the manufacturer or supplier terms on your invoice, so keep the invoice and serial number.`,
    })
  }
  faqs.push({ q: "How do I pay and get it delivered?", a: PAY_AND_DELIVERY(settings) })
  return faqs
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absUrl(c.path) })),
  }
}

export function faqJsonLd(faqs: QA[], url: string) {
  return {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }
}

/**
 * The delivery cost we can state for this product, or null when it is unknown.
 * A fee of 0 in shop settings means "confirmed at dispatch", not free, so it
 * only counts as free when a free-delivery threshold is set and met.
 */
export function knownShippingCost(price: number, settings: PublicShopSettings | null): number | null {
  const fee = settings?.default_shipping_fee ?? 0
  const free = settings?.free_shipping_threshold ?? null
  if (free != null && price >= free) return 0
  return fee > 0 ? fee : null
}

const SELLER = { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Internetily", url: SITE_URL }

function offerJsonLd(p: Product, settings: PublicShopSettings | null) {
  const shippingCost = knownShippingCost(p.price, settings)
  return {
    "@type": "Offer",
    url: absUrl(productPath(p.id)),
    price: p.price,
    priceCurrency: p.currency || "KES",
    availability: availability(p).inStock ? "https://schema.org/InStock" : "https://schema.org/BackOrder",
    itemCondition: "https://schema.org/NewCondition",
    seller: SELLER,
    areaServed: { "@type": "Country", name: "Kenya" },
    ...(shippingCost != null
      ? {
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: shippingCost, currency: "KES" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "KE" },
          },
        }
      : {}),
  }
}

export function productJsonLd(p: Product, crumbs: Crumb[], faqs: QA[], settings: PublicShopSettings | null) {
  const url = absUrl(productPath(p.id))
  const images = Array.from(new Set([p.image, p.hoverImage].filter(Boolean))).map(absUrl)
  const specs = Object.entries(p.specsSheet || {}).filter(([, v]) => v)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: p.name,
        url,
        sku: p.id,
        ...(isRealBrand(p.brand) ? { model: shortModel(p.name, p.brand) } : {}),
        description: p.longDescription || p.summary || p.description || p.name,
        category: p.category,
        ...(images.length ? { image: images } : {}),
        ...(isRealBrand(p.brand) ? { brand: { "@type": "Brand", name: p.brand } } : {}),
        ...(specs.length
          ? { additionalProperty: specs.map(([name, value]) => ({ "@type": "PropertyValue", name, value })) }
          : {}),
        offers: offerJsonLd(p, settings),
      },
      { ...breadcrumbJsonLd(crumbs), "@id": `${url}#breadcrumb` },
      faqJsonLd(faqs, url),
    ],
  }
}

// ── Category and brand hub pages ───────────────────────────────────────────

export function categoryTitle(c: ShopCategory): string {
  return fitTitle(`${c.name} Prices in Kenya`)
}

/** noun is already formatted: "routers & gateways", "MikroTik products". */
export function hubDescription(noun: string, items: Product[], extra?: string): string {
  const spread = priceSpread(items)
  return fitSentences([
    spread
      ? `Buy ${noun} in Kenya from ${formatShopMoney(spread.cheapest.price)}${items.length > 1 ? ` to ${formatShopMoney(spread.dearest.price)}` : ""}.`
      : `Buy ${noun} in Kenya.`,
    `${items.length} ${items.length === 1 ? "model" : "models"} with prices and stock.`,
    extra,
    "Pay with M-Pesa, delivery across Kenya.",
  ])
}

/** The one-paragraph answer at the top of a hub page. */
export function hubAnswer(noun: string, items: Product[], date = new Date()): string {
  const spread = priceSpread(items)
  if (!spread) return ""
  const inStock = items.filter((p) => availability(p).inStock).length
  const range =
    items.length === 1
      ? `The ${spread.cheapest.name} costs ${money(spread.cheapest)}.`
      : `${items.length} ${noun} are listed, from ${money(spread.cheapest)} for the ${spread.cheapest.name} to ${money(spread.dearest)} for the ${spread.dearest.name}.`
  return `${range} ${inStock === items.length ? "All are in stock." : `${inStock} of ${items.length} are in stock; the rest can be ordered.`} Prices checked on ${checkedOn(date)}.`
}

export function categoryFaqs(c: ShopCategory, items: Product[], settings: PublicShopSettings | null, date = new Date()): QA[] {
  const label = lowerLabel(c.name)
  const spread = priceSpread(items)
  const faqs: QA[] = []
  if (spread) {
    faqs.push({
      q: `How much do ${label} cost in Kenya?`,
      a: hubAnswer(label, items, date),
    })
    if (items.length > 2) {
      faqs.push({
        q: `Which of your ${label} costs the least?`,
        a: `The ${spread.cheapest.name} at ${money(spread.cheapest)}.${spread.cheapest.summary ? ` ${spread.cheapest.summary}` : ""}`,
      })
    }
  }
  const brands = brandGroups(items, 1)
  if (brands.length) {
    faqs.push({
      q: `Which brands of ${label} do you sell?`,
      a: `${listOf(brands.map((b) => `${b.brand} (${b.products.length})`))}.`,
    })
  }
  faqs.push({
    q: `Can you check which ${label} suit my network?`,
    a: "Yes. Send your parts list or network plan on WhatsApp and we check ports, power and capacity against it before you pay.",
  })
  faqs.push({ q: "How do I pay and get my order delivered?", a: PAY_AND_DELIVERY(settings) })
  return faqs
}

export function brandTitle(brand: string): string {
  return fitTitle(`${brand} Prices in Kenya`)
}

export function brandFaqs(brand: string, items: Product[], settings: PublicShopSettings | null, date = new Date()): QA[] {
  const spread = priceSpread(items)
  const byCategory = new Map<string, number>()
  for (const p of items) byCategory.set(p.category, (byCategory.get(p.category) || 0) + 1)
  const faqs: QA[] = []
  if (spread) {
    faqs.push({ q: `How much does ${brand} equipment cost in Kenya?`, a: hubAnswer(`${brand} products`, items, date) })
  }
  if (byCategory.size) {
    faqs.push({
      q: `Which ${brand} products do you stock?`,
      a: `${capFirst(listOf(Array.from(byCategory, ([cat, n]) => `${lowerLabel(cat)} (${n})`)))}.`,
    })
  }
  faqs.push({ q: `How do I buy ${brand} equipment in Kenya?`, a: PAY_AND_DELIVERY(settings) })
  return faqs
}

export function collectionJsonLd(opts: { path: string; name: string; description: string; items: Product[]; crumbs: Crumb[]; faqs: QA[] }) {
  const url = absUrl(opts.path)
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: opts.name,
        description: opts.description,
        isPartOf: { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: "Internetily" },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: opts.items.length,
          itemListElement: opts.items.map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absUrl(productPath(p.id)),
            name: p.name,
          })),
        },
      },
      { ...breadcrumbJsonLd(opts.crumbs), "@id": `${url}#breadcrumb` },
      ...(opts.faqs.length ? [faqJsonLd(opts.faqs, url)] : []),
    ],
  }
}

// ── Shop home ───────────────────────────────────────────────────────────────

/** Sales contact for the store schema; the WhatsApp line counts when no phone is set. */
function storeContact(settings: PublicShopSettings | null) {
  const telephone = settings?.support_phone || telephoneFromWhatsapp(settings?.whatsapp_number)
  const email = settings?.support_email
  if (!telephone && !email) return null
  return {
    "@type": "ContactPoint",
    contactType: "sales",
    areaServed: "KE",
    availableLanguage: ["en", "sw"],
    ...(email ? { email } : {}),
    ...(telephone ? { telephone } : {}),
  }
}

function telephoneFromWhatsapp(value?: string) {
  const digits = (value || "").replace(/\D/g, "")
  return digits.length >= 9 ? `+${digits}` : ""
}

/** Ordering steps as schema, so assistants can answer "how do I order from Internetily?". */
export function howToOrderJsonLd(steps: { title: string; copy: string }[]) {
  const url = absUrl("/shop/how-to-order")
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        "@id": `${url}#howto`,
        name: "How to order network equipment from Internetily Shop",
        url,
        step: steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.copy })),
      },
      {
        ...breadcrumbJsonLd([
          { name: "Shop", path: "/shop" },
          { name: "How to order", path: "/shop/how-to-order" },
        ]),
        "@id": `${url}#breadcrumb`,
      },
    ],
  }
}

export function shopHomeJsonLd(categories: ShopCategory[], settings: PublicShopSettings | null) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": `${SHOP_URL}#store`,
        name: SHOP_NAME,
        url: SHOP_URL,
        description: "Routers, Wi-Fi access points, PoE switches, fibre OLTs and ONTs, tools, Starlink and power backup for ISPs, installers, offices and homes in Kenya.",
        parentOrganization: SELLER,
        areaServed: { "@type": "Country", name: "Kenya" },
        currenciesAccepted: "KES",
        paymentAccepted: "M-Pesa",
        logo: absUrl("/internetily-icon-192.png"),
        image: absUrl("/internetily-icon-192.png"),
        ...(storeContact(settings) ? { contactPoint: storeContact(settings) } : {}),
      },
      {
        "@type": "ItemList",
        name: "Shop by category",
        itemListElement: categories.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          url: absUrl(categoryPath(c.slug)),
        })),
      },
    ],
  }
}
