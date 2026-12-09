import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/shop-ui/components/seo-blocks"
import { ShopHubPage } from "@/shop-ui/components/shop-hub-page"
import { getShopSnapshot } from "@/shop-ui/lib/shop-server"
import { catalogFilterHref } from "@/shop-ui/lib/shop-helpers"
import {
  absUrl,
  brandGroups,
  brandPath,
  categoryFaqs,
  categoryPath,
  categoryTitle,
  collectionJsonLd,
  hubAnswer,
  hubDescription,
  lowerLabel,
  productsInCategory,
  SHOP_NAME,
  type Crumb,
} from "@/shop-ui/lib/shop-seo"

export const revalidate = 600

type Params = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const snapshot = await getShopSnapshot()
  const category = snapshot.categories.find((c) => c.slug === slug)
  if (!category) return null
  const items = productsInCategory(snapshot.products, category)
  return items.length ? { ...snapshot, category, items } : null
}

export async function generateStaticParams() {
  const { categories } = await getShopSnapshot()
  return categories.map((c) => ({ slug: c.slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const data = await load(slug)
  if (!data) return { title: { absolute: `Category not found | ${SHOP_NAME}` }, robots: { index: false, follow: true } }
  const title = categoryTitle(data.category)
  const description = hubDescription(lowerLabel(data.category.name), data.items)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: categoryPath(slug) },
    openGraph: {
      title,
      description,
      url: absUrl(categoryPath(slug)),
      type: "website",
      siteName: SHOP_NAME,
      locale: "en_KE",
      ...(data.category.image ? { images: [{ url: absUrl(data.category.image), alt: data.category.name }] } : {}),
    },
  }
}

export default async function CategoryPage({ params }: Params) {
  const { slug } = await params
  const data = await load(slug)
  if (!data) notFound()

  const { category, items, settings, categories, products } = data
  const path = categoryPath(slug)
  const crumbs: Crumb[] = [
    { name: "Shop", path: "/shop" },
    { name: category.name, path },
  ]
  const faqs = categoryFaqs(category, items, settings)
  const brandPages = new Set(brandGroups(products).map((g) => g.slug))
  const brands = brandGroups(items, 1)
  const label = lowerLabel(category.name)

  return (
    <>
      <JsonLd
        data={collectionJsonLd({
          path,
          name: `${category.name} in Kenya`,
          description: hubDescription(label, items),
          items,
          crumbs,
          faqs,
        })}
      />
      <ShopHubPage
        crumbs={crumbs}
        eyebrow={`${items.length} ${items.length === 1 ? "product" : "products"}`}
        heading={`${category.name} in Kenya`}
        answer={hubAnswer(label, items)}
        intro={category.description}
        chipsLabel="Brands"
        chips={brands.map((b) => ({
          label: b.brand,
          note: String(b.products.length),
          // Link to the brand page when it exists; otherwise filter this category by brand.
          href: brandPages.has(b.slug) ? brandPath(b.brand) : `${catalogFilterHref(slug)}&brand=${encodeURIComponent(b.brand)}`,
        }))}
        items={items}
        tableColumn={{ label: "Brand", value: (p) => p.brand || "" }}
        faqs={faqs}
        faqTitle={`Questions about buying ${label}`}
        filterHref={catalogFilterHref(slug)}
        whatsappNumber={settings?.whatsapp_number}
        whatsappText={`Hi Internetily, please check my parts list for ${label}:`}
        othersLabel="Other categories"
        others={categories
          .filter((c) => c.slug !== slug)
          .map((c) => ({ label: c.name, href: categoryPath(c.slug), note: c.product_count ? `${c.product_count} products` : undefined }))}
      />
    </>
  )
}
