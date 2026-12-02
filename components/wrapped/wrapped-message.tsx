"use client"

import React from "react"
import Link from "next/link"
import { Gift, Loader2 } from "lucide-react"
import { WrappedBrand } from "./brand"

const shell = "fixed inset-0 z-[100] flex items-center justify-center p-6 text-white"
const bg = { background: "linear-gradient(160deg, #1e1b4b 0%, #831843 100%)" }

export function WrappedLoading({ label = "Wrapping up your year…" }: { label?: string }) {
  return (
    <div className={shell} style={bg} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-center">
        <WrappedBrand className="mb-4 text-sm" />
        <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
        <p className="text-base font-semibold">{label}</p>
      </div>
    </div>
  )
}

export function WrappedMessage({
  title, body, href, cta, onRetry,
}: { title: string; body: string; href: string; cta: string; onRetry?: () => void }) {
  return (
    <div className={shell} style={bg}>
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <WrappedBrand className="mb-2 text-sm" />
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15"><Gift className="h-8 w-8" aria-hidden /></span>
        <h1 className="text-2xl font-extrabold leading-tight">{title}</h1>
        <p className="text-base font-medium leading-relaxed text-white">{body}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {onRetry && (
            <button type="button" onClick={onRetry} className="min-h-[44px] rounded-full bg-amber-300 px-5 text-sm font-bold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Try again
            </button>
          )}
          <Link href={href} className="inline-flex min-h-[44px] items-center rounded-full bg-white px-5 text-sm font-bold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            {cta}
          </Link>
        </div>
      </div>
    </div>
  )
}
