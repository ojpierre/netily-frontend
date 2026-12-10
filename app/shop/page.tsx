import type { Metadata } from "next"
import { Navigation } from "@/shop-ui/components/navigation"
import { PremiumFooter } from "@/shop-ui/components/premium-footer"
import { ShopStorefront } from "@/shop-ui/components/shop-storefront"
import { JsonLd } from "@/shop-ui/components/seo-blocks"
import { ShopCatalogSeed } from "@/shop-ui/lib/use-shop-catalog"
import { getShopBanners, getShopSnapshot } from "@/shop-ui/lib/shop-server"
import { shopHomeJsonLd, SHOP_NAME, SHOP_URL } from "@/shop-ui/lib/shop-seo"

export const revalidate = 600

const title = "Network Equipment Shop Kenya | Routers, Fibre, Wi-Fi"
const description =
  "Buy MikroTik, Ubiquiti, TP-Link and VSOL routers, Wi-Fi access points, fibre OLTs, splicers, Starlink and power backup in Kenya. Pay with M-Pesa."

export const metadata: Metadata = {
  title: { absolute: `${title} | Internetily` },
  description,
  alternates: { canonical: "/shop" },
  openGraph: { title, description, url: SHOP_URL, type: "website", siteName: SHOP_NAME, locale: "en_KE" },
}

export default async function Home() {
  const [snapshot, banners] = await Promise.all([getShopSnapshot(), getShopBanners()])
  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={shopHomeJsonLd(snapshot.categories, snapshot.settings)} />
      <Navigation />
      <ShopCatalogSeed value={snapshot}>
        <ShopStorefront banners={banners} />
      </ShopCatalogSeed>
      <PremiumFooter />
    </main>
  )
}
