"use client"

import React from "react"
import { InternetilyLogo } from "@/components/internetily-logo"
import { cn } from "@/lib/utils"

/*
 * Internetily brand lockup for Netily Wrapped.
 *
 * Brand rules (public/brand-kit/README.txt): official artwork only, never
 * recoloured or stretched, white variant on the dark Wrapped gradients, at
 * least 24px tall on screen, clear space of one icon stem around it. One
 * Internetily lockup per view: the ISP's own logo stays the hero, Internetily
 * signs off.
 */
export function WrappedBrand({
  year,
  className,
  logoClassName = "h-6",
  label = "Wrapped",
}: {
  year?: number
  className?: string
  /** Height utility for the lockup; keep it at h-6 (24px) or larger on screen. */
  logoClassName?: string
  label?: string | null
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-white", className)}>
      <InternetilyLogo tone="onDark" className={cn("shrink-0", logoClassName)} />
      {label && (
        <>
          <span aria-hidden className="h-[1.1em] w-px bg-white/55" />
          <span className="whitespace-nowrap font-bold tracking-wide">
            {label}
            {year ? ` ${year}` : ""}
          </span>
        </>
      )}
    </span>
  )
}
