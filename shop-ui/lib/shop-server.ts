// Server-side shop data for SEO pages, the sitemap and the product feeds.
// Import only from server components and route handlers.
//
// Everything comes from the live shop API, cached for REVALIDATE seconds, so a
// product a superadmin adds, edits or hides reaches search pages without a
// deploy. The bundled starter catalogue is used only when the API is down or
// empty, the same rule the browser follows (use-shop-catalog.ts).
import { cache } from "react"
import { normalizeProduct, type Product } from "./products"
import type { PublicShopSettings, ShopBanner, ShopCategory } from "./shop-api"
import { featuredCatalog, featuredCategories } from "./featured-catalog"

export const REVALIDATE = 600

const API = (() => {
  const fromEnv = process.env.SHOP_API_URL || process.env.NEXT_PUBLIC_API_URL || ""
  return (/^https?:\/\//.test(fromEnv) ? fromEnv : "https://api.netily.co.ke/api/v1").replace(/\/+$/, "")
})()

class NotFound extends Error {}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: REVALIDATE, tags: ["shop"] },
    signal: AbortSignal.timeout(8000),
  })
  if (res.status === 404) throw new NotFound(path)
  if (!res.ok) throw new Error(`Shop API ${res.status} for ${path}`)
  return (await res.json()) as T
}

export interface ShopSnapshot {
  products: Product[]
  categories: ShopCategory[]
  settings: PublicShopSettings | null
  /** True when the API was unreachable or empty and the starter range is shown. */
  fallback: boolean
}

async function fetchAllProducts(): Promise<Product[]> {
  const out: Product[] = []
  for (let page = 1; page <= 20; page++) {
    const r = await get<{ count: number; results: unknown[] }>(`/shop/products/?page_size=200&page=${page}`)
    out.push(...r.results.map(normalizeProduct))
    if (!r.results.length || out.length >= r.count) break
  }
  return out
}

/** The whole public catalogue, deduplicated per request. */
export const getShopSnapshot = cache(async (): Promise<ShopSnapshot> => {
  const settings = await get<PublicShopSettings>("/shop/settings/").catch(() => null)
  try {
    const [products, categories] = await Promise.all([fetchAllProducts(), get<ShopCategory[]>("/shop/categories/")])
    if (products.length) {
      return { products, categories: categories.filter((c) => (c.product_count ?? 1) > 0), settings, fallback: false }
    }
  } catch {
    /* fall through to the starter range */
  }
  return { products: featuredCatalog, categories: featuredCategories, settings, fallback: true }
})

/** One product by slug. null means it does not exist (or is hidden). */
export const getShopProduct = cache(async (slug: string): Promise<Product | null> => {
  try {
    return normalizeProduct(await get<unknown>(`/shop/products/${encodeURIComponent(slug)}/`))
  } catch (e) {
    const snapshot = await getShopSnapshot()
    if (e instanceof NotFound && !snapshot.fallback) return null
    return snapshot.products.find((p) => p.id === slug) ?? null
  }
})

export const getRelatedProducts = cache(async (product: Product, limit = 4): Promise<Product[]> => {
  try {
    const r = await get<unknown[]>(`/shop/products/${encodeURIComponent(product.id)}/related/?limit=${limit}`)
    if (r.length) return r.map(normalizeProduct)
  } catch {
    /* use the snapshot below */
  }
  const { products } = await getShopSnapshot()
  return products
    .filter((x) => x.id !== product.id && (x.categorySlug ? x.categorySlug === product.categorySlug : x.category === product.category))
    .sort((a, b) => Number(!!b.isFeatured) - Number(!!a.isFeatured))
    .slice(0, limit)
})

/** Live hero banners. Empty on any failure, so the storefront falls back to the classic hero. */
export const getShopBanners = cache(async (): Promise<ShopBanner[]> => {
  try {
    const banners = await get<ShopBanner[]>("/shop/banners/")
    return Array.isArray(banners) ? banners.filter((b) => b && b.title) : []
  } catch {
    return []
  }
})
