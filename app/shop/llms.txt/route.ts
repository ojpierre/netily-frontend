// Plain-text catalogue for AI assistants and answer engines (llms.txt
// convention). Built from the live shop API, so it always lists what is on sale.
import { getShopSnapshot, REVALIDATE } from "@/shop-ui/lib/shop-server"
import { formatShopMoney } from "@/shop-ui/lib/currency"
import { availability, SITE_URL } from "@/shop-ui/lib/shop-helpers"
import { brandGroups, brandPath, categoryPath, checkedOn, deliverySentence, productPath, productsInCategory } from "@/shop-ui/lib/shop-seo"

export const revalidate = 600

export async function GET() {
  const { products, categories, settings } = await getShopSnapshot()
  const lines: string[] = [
    "# Internetily Shop",
    "",
    "> Network equipment for ISPs, installers, offices and homes in Kenya: routers, Wi-Fi access points, outdoor wireless, PoE switches, fibre OLTs and ONTs, tools, Starlink and power backup. Prices in Kenyan shillings (KSh).",
    "",
    `Shop: ${SITE_URL}/shop`,
    `Prices checked: ${checkedOn()} (this list refreshes every ${REVALIDATE / 60} minutes from the live shop)`,
    "Payment: M-Pesa. The buyer approves a prompt on their phone; the full amount shows before paying.",
    `Delivery: ${deliverySentence(settings)}`,
    `Help choosing: WhatsApp +${(settings?.whatsapp_number || "254100034307").replace(/\D/g, "")}. Engineers check parts lists before payment.`,
    `Policies: ${SITE_URL}/shop/policies/shipping-returns, ${SITE_URL}/shop/policies/warranty`,
    "",
  ]

  for (const c of categories) {
    const items = productsInCategory(products, c).sort((a, b) => a.price - b.price)
    if (!items.length) continue
    lines.push(`## ${c.name}`, "", `${SITE_URL}${categoryPath(c.slug)}`)
    if (c.description) lines.push("", c.description)
    lines.push("")
    for (const p of items) {
      const stock = availability(p).inStock ? "in stock" : "available to order"
      const pitch = p.summary ? ` ${p.summary}` : ""
      lines.push(`- [${p.name}](${SITE_URL}${productPath(p.id)}): ${formatShopMoney(p.price, p.currency)}, ${stock}.${pitch}`)
    }
    lines.push("")
  }

  const brands = brandGroups(products)
  if (brands.length) {
    lines.push("## Brands", "")
    for (const g of brands) lines.push(`- [${g.brand}](${SITE_URL}${brandPath(g.brand)}): ${g.products.length} products`)
    lines.push("")
  }

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": `public, max-age=0, s-maxage=${REVALIDATE}` },
  })
}
