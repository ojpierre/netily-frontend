// Category and brand hub pages. Server-rendered: the answer, price table,
// product links and FAQ are all in the HTML.
import Link from "next/link"
import { ArrowRight, MessageCircle, SlidersHorizontal } from "lucide-react"
import { Navigation } from "@/shop-ui/components/navigation"
import { PremiumFooter } from "@/shop-ui/components/premium-footer"
import { ProductCard } from "@/shop-ui/components/product-card"
import { Breadcrumbs, FaqList } from "@/shop-ui/components/seo-blocks"
import type { Product } from "@/shop-ui/lib/products"
import { formatShopMoney } from "@/shop-ui/lib/currency"
import { availability, HEADING_FONT, isOnSale, whatsappLink } from "@/shop-ui/lib/shop-helpers"
import { productPath, type Crumb, type QA } from "@/shop-ui/lib/shop-seo"

export interface HubLink {
  label: string
  href: string
  note?: string
}

interface ShopHubPageProps {
  crumbs: Crumb[]
  eyebrow: string
  heading: string
  /** One paragraph that answers "how much / what is there" outright. */
  answer: string
  intro?: string
  chips?: HubLink[]
  chipsLabel?: string
  items: Product[]
  /** Second column of the price table: "Brand" on category pages, "Category" on brand pages. */
  tableColumn: { label: string; value: (p: Product) => string }
  faqs: QA[]
  faqTitle: string
  filterHref: string
  whatsappNumber?: string | null
  whatsappText: string
  others: HubLink[]
  othersLabel: string
}

export function ShopHubPage(props: ShopHubPageProps) {
  // Featured first, then in-stock, then price, so the grid leads with what sells.
  const items = [...props.items].sort(
    (a, b) =>
      Number(!!b.isFeatured) - Number(!!a.isFeatured) ||
      Number(availability(b).inStock) - Number(availability(a).inStock) ||
      a.price - b.price,
  )
  const byPrice = [...props.items].sort((a, b) => a.price - b.price)

  return (
    <main className="min-h-screen bg-white text-[#17252d]">
      <Navigation />

      <section className="border-b border-[#dce4e8] bg-[#f3f7f8]">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-28 sm:px-6 lg:px-8 lg:pt-[124px]">
          <Breadcrumbs crumbs={props.crumbs} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#0874cf]">{props.eyebrow}</p>
          <h1 className={`${HEADING_FONT} mt-2 max-w-3xl text-3xl font-semibold leading-tight tracking-tight sm:text-4xl`}>{props.heading}</h1>
          {props.answer && <p className="mt-4 max-w-3xl text-base leading-7 text-[#17252d]">{props.answer}</p>}
          {props.intro && <p className="mt-3 max-w-3xl text-[15px] leading-7 text-[#56656f]">{props.intro}</p>}

          {props.chips && props.chips.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold">{props.chipsLabel}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {props.chips.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#dce4e8] bg-white px-3.5 text-sm font-medium outline-none transition hover:border-[#0874cf] hover:text-[#0874cf] focus-visible:ring-2 focus-visible:ring-[#0874cf]">
                      {c.label}
                      {c.note && <span className="text-xs text-[#56656f]">{c.note}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href={props.filterHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#0874cf] px-5 text-sm font-semibold text-white outline-none transition hover:bg-[#075faa] focus-visible:ring-2 focus-visible:ring-[#0874cf] focus-visible:ring-offset-2">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filter by price and brand
            </Link>
            <a href={whatsappLink(props.whatsappNumber, props.whatsappText)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#dce4e8] bg-white px-5 text-sm font-semibold outline-none transition hover:border-[#0874cf] hover:text-[#0874cf] focus-visible:ring-2 focus-visible:ring-[#0874cf]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Get your parts list checked
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-labelledby="hub-products">
        <h2 id="hub-products" className="sr-only">Products</h2>
        <ul className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((p, i) => (
            <li key={p.id} className="min-w-0">
              <ProductCard product={p} priority={i < 4} />
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-[#dce4e8]" aria-labelledby="hub-prices">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
          <h2 id="hub-prices" className={`${HEADING_FONT} text-2xl font-semibold tracking-tight`}>Price list</h2>
          <p className="mt-2 text-sm text-[#56656f]">Lowest price first, in Kenyan shillings. Delivery is added at checkout.</p>
          <div className="mt-5 overflow-hidden rounded-xl border border-[#dce4e8]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f3f7f8] text-xs uppercase tracking-wide text-[#56656f]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">{props.tableColumn.label}</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Price</th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce4e8]">
                {byPrice.map((p) => {
                  const stock = availability(p)
                  return (
                    <tr key={p.id}>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href={productPath(p.id)} className="hover:text-[#0874cf] hover:underline">{p.name}</Link>
                        <span className="mt-0.5 block text-xs font-normal text-[#56656f] md:hidden">{stock.label}</span>
                      </th>
                      <td className="hidden px-4 py-3 text-[#56656f] sm:table-cell">{props.tableColumn.value(p) || "-"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                        {formatShopMoney(p.price, p.currency)}
                        {isOnSale(p) && <span className="block text-xs font-normal text-[#56656f] line-through">{formatShopMoney(p.compareAtPrice as number, p.currency)}</span>}
                      </td>
                      <td className={`hidden px-4 py-3 md:table-cell ${stock.inStock ? "text-[#168564]" : "text-[#56656f]"}`}>{stock.label}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <FaqList faqs={props.faqs} title={props.faqTitle} id="hub-questions" />

      {props.others.length > 0 && (
        <section className="border-t border-[#dce4e8] bg-[#f3f7f8]" aria-labelledby="hub-others">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <h2 id="hub-others" className={`${HEADING_FONT} text-xl font-semibold tracking-tight`}>{props.othersLabel}</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {props.others.map((o) => (
                <li key={o.href}>
                  <Link href={o.href} className="group flex h-full items-center justify-between gap-3 rounded-xl border border-[#dce4e8] bg-white px-4 py-3.5 text-sm font-semibold outline-none transition hover:border-[#0874cf] focus-visible:ring-2 focus-visible:ring-[#0874cf]">
                    <span>
                      {o.label}
                      {o.note && <span className="block text-xs font-normal text-[#56656f]">{o.note}</span>}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#56656f] transition group-hover:translate-x-0.5 group-hover:text-[#0874cf]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <PremiumFooter />
    </main>
  )
}
