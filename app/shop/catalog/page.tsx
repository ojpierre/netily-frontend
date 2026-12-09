import type { Metadata } from "next"
import { Suspense } from "react"
import { Navigation } from "@/shop-ui/components/navigation"
import { PremiumFooter } from "@/shop-ui/components/premium-footer"
import { ShopCatalogExperience } from "@/shop-ui/components/shop-catalog-experience"
import { ShopCatalogSeed } from "@/shop-ui/lib/use-shop-catalog"
import { getShopSnapshot } from "@/shop-ui/lib/shop-server"
import { resolveCategory } from "@/shop-ui/lib/shop-helpers"
import { brandGroups, brandPath, brandSlug, categoryPath } from "@/shop-ui/lib/shop-seo"

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || ""

/**
 * The catalogue is a filtering tool. A single category or brand filter points
 * search engines at that hub page; any other filter combination points at the
 * plain catalogue, so filtered URLs never compete with the hubs.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams
  const cat = one(sp.cat)
  const brand = one(sp.brand)
  const others = Object.keys(sp).filter((k) => k !== "cat" && k !== "brand")
  const { categories, products } = await getShopSnapshot()

  let canonical = "/shop/catalog"
  if (!others.length && cat && !brand) {
    const c = resolveCategory(cat, categories)
    if (c) canonical = categoryPath(c.slug)
  } else if (!others.length && brand && !cat) {
    const g = brandGroups(products).find((x) => x.slug === brandSlug(brand))
    if (g) canonical = brandPath(g.brand)
  }

  return {
    title: { absolute: "Shop network equipment in Kenya | Internetily" },
    description:
      "Browse routers, Wi-Fi access points, PoE switches, fibre OLTs and ONTs, splicers, Starlink and power backup. Filter by brand and price, and pay with M-Pesa.",
    alternates: { canonical },
  }
}

export default async function ShopCatalogPage() {
  const snapshot = await getShopSnapshot()
  return (
    <main className="min-h-screen bg-white text-foreground">
      <Navigation />
      <ShopCatalogSeed value={snapshot}>
        <Suspense fallback={<div className="min-h-screen bg-white" />}>
          <ShopCatalogExperience />
        </Suspense>
      </ShopCatalogSeed>
      <PremiumFooter />
    </main>
  )
}
