// Google Merchant Center product feed (RSS 2.0 with the g: namespace).
// Register https://netily.co.ke/shop/merchant-feed.xml as a scheduled fetch in
// Merchant Center to show products in free Google Shopping listings. Built from
// the live shop, so new products and price changes flow through on the next fetch.
import { getShopSnapshot } from "@/shop-ui/lib/shop-server"
import { availability, isOnSale, SITE_URL } from "@/shop-ui/lib/shop-helpers"
import { absUrl, isRealBrand, knownShippingCost, productPath } from "@/shop-ui/lib/shop-seo"

export const revalidate = 600

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;")
const amount = (value: number, currency: string) => `${value.toFixed(2)} ${currency || "KES"}`

export async function GET() {
  const { products, settings, fallback } = await getShopSnapshot()
  // Never publish the starter range as live offers: if the API is down, send an
  // empty feed rather than prices nobody confirmed.
  const live = fallback ? [] : products.filter((p) => p.image && p.price > 0)

  const items = live.map((p) => {
    const description = p.longDescription || p.summary || p.details.join(". ") || p.name
    const onSale = isOnSale(p)
    // Omitted when unknown: Merchant Center then uses the account shipping settings.
    const shipping = knownShippingCost(p.price, settings)
    const extra = [p.hoverImage && p.hoverImage !== p.image ? `<g:additional_image_link>${esc(absUrl(p.hoverImage))}</g:additional_image_link>` : ""]
    return [
      "<item>",
      `<g:id>${esc(p.id)}</g:id>`,
      `<g:title>${esc(p.name.slice(0, 150))}</g:title>`,
      `<g:description>${esc(description.slice(0, 5000))}</g:description>`,
      `<g:link>${esc(absUrl(productPath(p.id)))}</g:link>`,
      `<g:image_link>${esc(absUrl(p.image))}</g:image_link>`,
      ...extra.filter(Boolean),
      `<g:availability>${availability(p).inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
      `<g:price>${amount(onSale ? (p.compareAtPrice as number) : p.price, p.currency)}</g:price>`,
      onSale ? `<g:sale_price>${amount(p.price, p.currency)}</g:sale_price>` : "",
      "<g:condition>new</g:condition>",
      isRealBrand(p.brand) ? `<g:brand>${esc(p.brand as string)}</g:brand>` : "",
      "<g:identifier_exists>no</g:identifier_exists>",
      `<g:product_type>${esc(p.category)}</g:product_type>`,
      shipping != null ? `<g:shipping><g:country>KE</g:country><g:price>${amount(shipping, "KES")}</g:price></g:shipping>` : "",
      "</item>",
    ]
      .filter(Boolean)
      .join("")
  })

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>Internetily Shop</title>
<link>${SITE_URL}/shop</link>
<description>Network equipment for ISPs, installers, offices and homes in Kenya.</description>
${items.join("\n")}
</channel>
</rss>`

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=600" },
  })
}
