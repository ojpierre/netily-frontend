"use client"
import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from "react"
import type { Product } from "./products"
import { shopApi, type PublicShopSettings, type ShopCategory } from "./shop-api"
import { featuredCatalog, featuredCategories } from "./featured-catalog"

export interface CatalogSeed {
  products: Product[]
  categories: ShopCategory[]
  settings: PublicShopSettings | null
  fallback: boolean
}

const SeedContext = createContext<CatalogSeed | null>(null)

/**
 * Server pages wrap their client UI in this with the catalogue they already
 * fetched (shop-server.ts). The first HTML then lists real products instead of
 * skeletons, which is what search engines and AI crawlers read.
 */
export function ShopCatalogSeed({ value, children }: { value: CatalogSeed; children: ReactNode }) {
  return createElement(SeedContext.Provider, { value }, children)
}

/**
 * Live catalogue from the shop API. The bundled starter catalogue is used only
 * when the API is unreachable or has no products yet, never merged in, so a
 * product a superadmin hides or deletes does not come back from the fallback.
 * With a server seed there is no client fetch at all.
 */
export function useShopCatalog() {
  const seed = useContext(SeedContext)
  const [products, setProducts] = useState<Product[]>(seed?.products ?? [])
  const [categories, setCategories] = useState<ShopCategory[]>(seed?.categories ?? [])
  const [settings, setSettings] = useState<PublicShopSettings | null>(seed?.settings ?? null)
  const [loading, setLoading] = useState(!seed)
  const [error, setError] = useState<string | null>(null)
  const [usingFallback, setUsingFallback] = useState(seed?.fallback ?? false)

  useEffect(() => {
    if (seed) return
    let cancelled = false
    Promise.all([
      shopApi.getProducts({ page_size: "200" }),
      shopApi.getCategories(),
      shopApi.getSettings().catch(() => null),
    ])
      .then(([p, c, s]) => {
        if (cancelled) return
        setSettings(s)
        if (p.results.length) {
          setProducts(p.results)
          setCategories(c.filter((category) => (category.product_count ?? 1) > 0))
        } else {
          setProducts(featuredCatalog)
          setCategories(featuredCategories)
          setUsingFallback(true)
        }
      })
      .catch(() => {
        if (cancelled) return
        setProducts(featuredCatalog)
        setCategories(featuredCategories)
        setUsingFallback(true)
        setError("We could not reach the shop just now. Showing our standard range.")
      })
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [seed])

  return { products, categories, settings, loading, error, usingFallback }
}
