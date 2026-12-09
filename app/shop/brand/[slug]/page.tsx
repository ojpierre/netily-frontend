import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/shop-ui/components/seo-blocks"
import { ShopHubPage } from "@/shop-ui/components/shop-hub-page"
import { getShopSnapshot } from "@/shop-ui/lib/shop-server"
import { brandHref } from "@/shop-ui/lib/shop-helpers"
import {
  absUrl,
  brandFaqs,
  brandGroups,
  brandPath,
  brandTitle,
  categoryPath,
  collectionJsonLd,
  hubAnswer,
  hubDescription,
  MIN_BRAND_PRODUCTS,
  SHOP_NAME,
  type Crumb,
} from "@/shop-ui/lib/shop-seo"

// A brand gets a page automatically once it has MIN_BRAND_PRODUCTS live
// products; below that it would be a thin page, so it 404s and stays out of
// the sitemap.
export const revalidate = 600

type Params = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const snapshot = await getShopSnapshot()
  const group = brandGroups(snapshot.products).find((g) => g.slug === slug)
  return group ? { ...snapshot, ...group } : null
}

export async function generateStaticParams() {
  const { products } = await getShopSnapshot()
  return brandGroups(products).map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const data = await load(slug)
  if (!data) return { title: { absolute: `Brand not found | ${SHOP_NAME}` }, robots: { index: false, follow: true } }
  const title = brandTitle(data.brand)
  const description = hubDescription(`${data.brand} equipment`, data.products)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: brandPath(data.brand) },
    openGraph: { title, description, url: absUrl(brandPath(data.brand)), type: "website", siteName: SHOP_NAME, locale: "en_KE" },
  }
}

export default async function BrandPage({ params }: Params) {
  const { slug } = await params
  const data = await load(slug)
  if (!data || data.products.length < MIN_BRAND_PRODUCTS) notFound()

  const { brand, products: items, settings, categories, products } = data
  const path = brandPath(brand)
  const crumbs: Crumb[] = [
    { name: "Shop", path: "/shop" },
    { name: brand, path },
  ]
  const faqs = brandFaqs(brand, items, settings)
  const categoryChips = categories
    .map((c) => ({ c, n: items.filter((p) => p.categorySlug === c.slug).length }))
    .filter((x) => x.n > 0)

  return (
    <>
      <JsonLd
        data={collectionJsonLd({
          path,
          name: `${brand} in Kenya`,
          description: hubDescription(`${brand} equipment`, items),
          items,
          crumbs,
          faqs,
        })}
      />
      <ShopHubPage
        crumbs={crumbs}
        eyebrow={`${items.length} ${brand} products`}
        heading={`${brand} prices in Kenya`}
        answer={hubAnswer(`${brand} products`, items)}
        chipsLabel={`${brand} by category`}
        chips={categoryChips.map(({ c, n }) => ({ label: c.name, note: String(n), href: categoryPath(c.slug) }))}
        items={items}
        tableColumn={{ label: "Category", value: (p) => p.category }}
        faqs={faqs}
        faqTitle={`Questions about buying ${brand}`}
        filterHref={brandHref(brand)}
        whatsappNumber={settings?.whatsapp_number}
        whatsappText={`Hi Internetily, I would like a quote for ${brand} equipment:`}
        othersLabel="Other brands"
        others={brandGroups(products)
          .filter((g) => g.slug !== slug)
          .map((g) => ({ label: g.brand, href: brandPath(g.brand), note: `${g.products.length} products` }))}
      />
    </>
  )
}
