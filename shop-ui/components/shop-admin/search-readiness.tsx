"use client"

// Shows the shop admin how a product will look in Google and what it still
// needs to rank and to be quoted by AI assistants. The title and description
// come from the same functions the live product page uses (shop-seo.ts), so
// the preview is exactly what gets published.
import { Check, Circle } from "lucide-react"
import type { Product } from "@/shop-ui/lib/products"
import { isRealBrand, productDescription, productTitle } from "@/shop-ui/lib/shop-seo"
import { cx } from "./ui"

export interface ReadinessInput {
  name: string
  slug: string
  brand: string
  categoryName: string
  summary: string
  long_description: string
  price: string
  compare_at_price: string
  track_stock: boolean
  stock_quantity: string
  image: string
  details: string[]
  specs: { key: string; value: string }[]
  warranty: string
}

function toProduct(f: ReadinessInput): Product {
  const specs = Object.fromEntries(f.specs.filter((s) => s.key.trim() && s.value.trim()).map((s) => [s.key.trim(), s.value.trim()]))
  const long = f.long_description.trim()
  return {
    id: f.slug || "new-product",
    name: f.name.trim() || "Product name",
    price: Number(f.price) || 0,
    currency: "KES",
    compareAtPrice: Number(f.compare_at_price) || null,
    category: f.categoryName,
    brand: f.brand.trim(),
    inStock: !f.track_stock || Number(f.stock_quantity) > 0,
    warranty: f.warranty.trim(),
    specsSheet: specs,
    image: f.image,
    hoverImage: f.image,
    summary: f.summary.trim(),
    description: f.summary.trim() || long.slice(0, 160),
    longDescription: long,
    materials: [],
    care: [],
    sizes: [],
    colors: [],
    details: f.details.filter((d) => d.trim()),
    madeIn: "",
  }
}

export function SearchReadiness({ form }: { form: ReadinessInput }) {
  const p = toProduct(form)
  const checks = [
    { ok: isRealBrand(p.brand), label: "Brand", why: "Google Shopping needs it, and 2+ products from one brand get their own brand page." },
    { ok: (p.summary || "").length >= 40, label: "Summary of 40+ characters", why: "Becomes the Google description and the answer to “What is it used for?”." },
    { ok: p.longDescription.length >= 120, label: "Description of 120+ characters", why: "Gives search engines and AI assistants the context to recommend it." },
    { ok: p.details.length >= 3, label: "3+ key features", why: "Listed in the product's question-and-answer section." },
    { ok: Object.keys(p.specsSheet || {}).length >= 3, label: "3+ specifications", why: "AI assistants quote spec tables when comparing models." },
    { ok: !!p.image, label: "Photo", why: "Required for Google Shopping and image search." },
    { ok: !!p.warranty, label: "Warranty", why: "Answers “What warranty does it come with?”." },
  ]
  const done = checks.filter((c) => c.ok).length
  const url = `netily.co.ke › shop › product › ${p.id}`

  return (
    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Search readiness</p>
        <span className={cx("rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums", done === checks.length ? "bg-emerald-500/15 text-emerald-300" : done >= 5 ? "bg-amber-500/15 text-amber-200" : "bg-red-500/15 text-red-300")}>
          {done}/{checks.length}
        </span>
      </div>

      <div className="rounded-xl bg-white p-3 text-left">
        <p className="truncate text-[11px] text-[#4d5156]">{url}</p>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-5 text-[#1a0dab]">{productTitle(p)}</p>
        <p className="mt-1 line-clamp-3 text-xs leading-[18px] text-[#4d5156]">{productDescription(p)}</p>
      </div>
      <p className="text-[11px] leading-4 text-slate-500">How the product can appear in Google. The page also gets price, stock and FAQ data automatically.</p>

      <ul className="space-y-2">
        {checks.map((c) => (
          <li key={c.label} className="flex gap-2 text-xs">
            {c.ok ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" /> : <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />}
            <span>
              <span className={c.ok ? "text-slate-300" : "font-medium text-white"}>{c.label}</span>
              <span className="sr-only">{c.ok ? " (done)" : " (missing)"}</span>
              {!c.ok && <span className="block leading-4 text-slate-500">{c.why}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
