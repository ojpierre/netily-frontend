"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, X } from "lucide-react"
import { useWrappedStatus } from "@/lib/wrapped/use-wrapped-status"

const dismissKey = (year: number) => `netily-wrapped-banner-dismissed:${year}`

function GiftBox({ animate }: { animate: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden>
      <rect x="10" y="28" width="44" height="28" rx="4" fill="#fde68a" />
      <rect x="29" y="28" width="6" height="28" fill="#be123c" />
      <motion.g
        animate={animate ? { y: [0, -7, 0], rotate: [0, -4, 0] } : undefined}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut", times: [0, 0.4, 1] }}
        style={{ transformOrigin: "32px 28px" }}
      >
        <rect x="7" y="18" width="50" height="12" rx="4" fill="#fcd34d" />
        <rect x="29" y="18" width="6" height="12" fill="#be123c" />
        <path d="M32 18 C24 6 12 10 18 17 C21 20 29 19 32 18 Z" fill="#fb7185" />
        <path d="M32 18 C40 6 52 10 46 17 C43 20 35 19 32 18 Z" fill="#fb7185" />
      </motion.g>
    </svg>
  )
}

export function WrappedBanner() {
  const { status } = useWrappedStatus()
  const reduced = useReducedMotion()
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    if (!status) return
    try { setDismissed(window.localStorage.getItem(dismissKey(status.year)) === "1") } catch { setDismissed(false) }
  }, [status])

  if (!status || !status.can_view || dismissed) return null

  const done = status.completed
  const dismiss = () => {
    setDismissed(true)
    try { window.localStorage.setItem(dismissKey(status.year), "1") } catch { /* ignore */ }
  }

  return (
    <motion.section
      initial={reduced ? false : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      aria-label={`Netily Wrapped ${status.year}`}
      className="relative overflow-hidden rounded-2xl text-white shadow-lg"
      style={{ background: "linear-gradient(120deg, #4c1d95 0%, #9d174d 100%)" }}
    >
      <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex flex-wrap items-center gap-4 p-4 pr-12 sm:px-5">
        <GiftBox animate={!reduced} />
        <div className="min-w-0 flex-1">
          <p className="text-base font-extrabold leading-tight sm:text-lg">
            {done ? `Your Netily Wrapped ${status.year}` : `Your Netily Wrapped ${status.year} is ready 🎁`}
          </p>
          <p className="mt-0.5 text-sm font-medium text-white">
            {done ? "Replay · Share your card" : "See what you built"}
          </p>
        </div>
        <Link
          href="/admin/wrapped"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-[#4c1d95] transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {done ? "Replay" : "Unwrap"}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss Netily Wrapped banner"
        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.section>
  )
}
