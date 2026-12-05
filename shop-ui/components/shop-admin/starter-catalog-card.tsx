"use client"

import { useEffect, useState } from "react"
import { DatabaseZap, PackagePlus, X } from "lucide-react"
import { safeStorage } from "@/lib/safe-storage"
import { Btn, ConfirmDialog, card, cx } from "./ui"
import type { StarterCatalogStatus } from "./types"

const DISMISS_KEY = "netily_shop_starter_dismissed"

/**
 * Offers to copy the scraped starter catalogue into the database, where every
 * product becomes editable in this console. Hidden once everything is imported.
 *
 * Until something is imported the storefront shows a built-in copy of these
 * products (shop-ui/lib/featured-catalog.ts) that cannot be edited here; the
 * wording makes that clear, because it is the usual "why can't I edit this?".
 */
export function StarterCatalogCard({ status, importing, onImport }: {
  status: StarterCatalogStatus | null
  importing: boolean
  onImport: () => Promise<void> | void
}) {
  const [confirm, setConfirm] = useState(false)
  const [dismissed, setDismissed] = useState<string | null>(null)
  useEffect(() => setDismissed(safeStorage.get(DISMISS_KEY)), [])
  if (!status || status.products_missing <= 0) return null

  const emptyShop = status.shop_product_count === 0
  // When some starter products are missing on purpose (deleted), let the superadmin
  // hide the card. It returns if the number changes, e.g. new products in the file.
  const dismissible = !emptyShop && status.products_in_shop > 0
  if (dismissible && dismissed === String(status.products_missing)) return null
  const dismiss = () => {
    safeStorage.set(DISMISS_KEY, String(status.products_missing))
    setDismissed(String(status.products_missing))
  }
  const n = status.products_missing
  const plural = (k: number, one: string, many: string) => `${k.toLocaleString("en-KE")} ${k === 1 ? one : many}`

  return (
    <section
      aria-labelledby="starter-catalog-title"
      className={cx(card, "flex flex-col gap-4 p-5 sm:flex-row sm:items-center", emptyShop && "border-violet-500/40 bg-violet-500/[0.07]")}
    >
      <span className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl", emptyShop ? "bg-violet-600 text-white" : "bg-slate-800 text-violet-300")}>
        <DatabaseZap className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h3 id="starter-catalog-title" className="text-sm font-semibold text-white">
          {emptyShop ? "Make the starter catalogue editable" : `${plural(n, "starter product is", "starter products are")} not in your shop`}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-400">
          {emptyShop
            ? `Your storefront is showing the built-in range of ${status.products_total} products, which can't be changed here. Import it once and every product, price, photo and category becomes editable in this console.`
            : status.products_in_shop > 0
              ? `${plural(status.products_in_shop, "starter product is", "starter products are")} already here. The rest were deleted or never imported. Import to add them back; nothing you edited is touched.`
              : `None of the ${status.products_total} starter products are in your shop yet. Import them to sell and edit them alongside your own products.`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {dismissible && (
          <Btn variant="ghost" onClick={dismiss} aria-label="Dismiss: keep these products out of the shop">
            <X className="h-4 w-4" aria-hidden />Dismiss
          </Btn>
        )}
        <Btn variant={dismissible ? "secondary" : "primary"} onClick={() => setConfirm(true)} loading={importing}>
          {!importing && <PackagePlus className="h-4 w-4" aria-hidden />}
          Import {plural(n, "product", "products")}
        </Btn>
      </div>

      <ConfirmDialog
        open={confirm}
        title={`Import ${plural(n, "starter product", "starter products")}?`}
        confirmLabel={`Import ${plural(n, "product", "products")}`}
        loading={importing}
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          await onImport()
          setConfirm(false)
        }}
        description={
          <span className="block space-y-2">
            <span className="block">
              Adds {plural(n, "product", "products")}
              {status.categories_missing > 0 ? ` and ${plural(status.categories_missing, "category", "categories")}` : ""} from the starter catalogue.
            </span>
            <span className="block">
              They go live straight away with stock not tracked. Products already in your shop, and any changes you have made, are left exactly as they are.
            </span>
            <span className="block">Afterwards you can edit, hide or delete any of them like your own products.</span>
          </span>
        }
      />
    </section>
  )
}
