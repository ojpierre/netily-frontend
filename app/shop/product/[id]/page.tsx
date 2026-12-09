import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ProductPageClient } from "@/shop-ui/components/product-page-client"
import { JsonLd } from "@/shop-ui/components/seo-blocks"
import { getRelatedProducts, getShopProduct, getShopSnapshot } from "@/shop-ui/lib/shop-server"
import {
  absUrl,
  categoryPath,
  productDescription,
  productFaqs,
  productJsonLd,
  productPath,
  productTitle,
  SHOP_NAME,
  type Crumb,
} from "@/shop-ui/lib/shop-seo"

// Rebuilt in the background at most every 10 minutes, so price and stock
// edits in the shop admin reach search engines without a deploy.
export const revalidate = 600

type Params = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params
  const product = await getShopProduct(id)
  if (!product) {
    return { title: { absolute: `Product not found | ${SHOP_NAME}` }, robots: { index: false, follow: true } }
  }
  const title = productTitle(product)
  const description = productDescription(product)
  const url = absUrl(productPath(product.id))
  const image = product.image ? absUrl(product.image) : undefined
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: productPath(product.id) },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: SHOP_NAME,
      locale: "en_KE",
      ...(image ? { images: [{ url: image, alt: product.name }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
    other: {
      "product:price:amount": String(product.price),
      "product:price:currency": product.currency || "KES",
      "product:availability": product.inStock === false ? "available for order" : "in stock",
    },
  }
}

export default async function ProductPage({ params }: Params) {
  const { id } = await params
  const product = await getShopProduct(id)
  if (!product) notFound()

  const [related, { settings }] = await Promise.all([getRelatedProducts(product), getShopSnapshot()])
  const faqs = productFaqs(product, settings)
  const crumbs: Crumb[] = [
    { name: "Shop", path: "/shop" },
    ...(product.categorySlug ? [{ name: product.category, path: categoryPath(product.categorySlug) }] : []),
    { name: product.name, path: productPath(product.id) },
  ]

  return (
    <>
      <JsonLd data={productJsonLd(product, crumbs, faqs, settings)} />
      <ProductPageClient key={product.id} id={product.id} initialProduct={product} initialRelated={related} faqs={faqs} />
    </>
  )
}
