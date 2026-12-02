"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react"
import type { CardContext, StoryData, WrappedCardData } from "@/lib/wrapped/types"
import { cardAriaText } from "@/lib/wrapped/copy"
import { renderableCards, WrappedCardView, backgroundFor } from "./cards"
import { WrappedBrand } from "./brand"

export interface StoryPlayerProps {
  story: StoryData
  onExit: () => void
  /** Fired once when the viewer reaches the thank-you (or summary) card. */
  onReachThanks?: () => void
  /** Fired after the owner shares or downloads their card. */
  onShared?: () => void
  /** localStorage scope for "remember position for 24h". */
  storageKey?: string
  /** Small chip under the progress bars, e.g. "Viewing as Pink4". */
  chip?: string
  /** Extra header actions (e.g. a refresh button). */
  headerActions?: React.ReactNode
  /** Platform public/marketing mode. */
  publicMode?: boolean
  forceReduced?: boolean
}

const DWELL: Record<string, number> = {
  intro: 6000, thanks: 9500, customers: 7500, data: 7500, hotspot: 7500, archetype: 7500, summary: Infinity,
}
const DEFAULT_DWELL = 7000
const RESUME_WINDOW_MS = 24 * 60 * 60 * 1000

function readPosition(key: string | undefined, total: number): number {
  if (!key || typeof window === "undefined") return 0
  try {
    const raw = window.localStorage.getItem(`netily-wrapped-pos:${key}`)
    if (!raw) return 0
    const { idx, ts } = JSON.parse(raw) as { idx: number; ts: number }
    if (Date.now() - ts < RESUME_WINDOW_MS && Number.isInteger(idx) && idx > 0 && idx < total) return idx
  } catch { /* storage unavailable */ }
  return 0
}
function writePosition(key: string | undefined, idx: number) {
  if (!key || typeof window === "undefined") return
  try { window.localStorage.setItem(`netily-wrapped-pos:${key}`, JSON.stringify({ idx, ts: Date.now() })) } catch { /* ignore */ }
}

const FOCUSABLE = 'button:not([disabled]), a[href], [role="switch"], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function StoryPlayer({ story, onExit, onReachThanks, onShared, storageKey, chip, headerActions, publicMode = false, forceReduced = false }: StoryPlayerProps) {
  const prefersReduced = useReducedMotion()
  const reduced = !!prefersReduced || forceReduced
  const cards = useMemo(() => renderableCards(story), [story])
  const total = cards.length

  const [idx, setIdx] = useState(0)
  const [ready, setReady] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [holding, setHolding] = useState(false)
  const [hidden, setHidden] = useState(false)
  const paused = userPaused || holding || hidden

  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const barRefs = useRef<(HTMLDivElement | null)[]>([])
  const elapsed = useRef(0)
  const reachedRef = useRef(false)
  const exitRef = useRef(onExit)
  exitRef.current = onExit

  // Restore position (after mount so SSR output matches).
  useEffect(() => {
    setIdx(readPosition(storageKey, total))
    setReady(true)
  }, [storageKey, total])

  useEffect(() => { if (ready) writePosition(storageKey, idx) }, [ready, storageKey, idx])

  const go = useCallback((delta: number) => {
    setIdx((i) => Math.max(0, Math.min(total - 1, i + delta)))
  }, [total])

  const current = cards[idx] as WrappedCardData | undefined

  // Reaching the thank-you card counts as "completed".
  useEffect(() => {
    if (!ready || !current || reachedRef.current) return
    if (current.id === "thanks" || current.id === "summary") {
      reachedRef.current = true
      onReachThanks?.()
    }
  }, [ready, current, onReachThanks])

  // Progress bars + auto-advance.
  const dwell = current ? DWELL[current.id] ?? DEFAULT_DWELL : DEFAULT_DWELL
  useEffect(() => {
    elapsed.current = 0
    barRefs.current.forEach((b, i) => { if (b) b.style.transform = `scaleX(${i < idx || (reduced && i === idx) ? 1 : 0})` })
  }, [idx, reduced, total])

  useEffect(() => {
    if (!ready || reduced) return
    if (!Number.isFinite(dwell)) {
      const bar = barRefs.current[idx]
      if (bar) bar.style.transform = "scaleX(1)"
      return
    }
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = now - last
      last = now
      if (!paused) elapsed.current += dt
      const p = Math.min(1, elapsed.current / dwell)
      const bar = barRefs.current[idx]
      if (bar) bar.style.transform = `scaleX(${p})`
      if (p >= 1) {
        if (idx < total - 1) setIdx(idx + 1)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [ready, idx, dwell, paused, reduced, total])

  useEffect(() => {
    const onVis = () => setHidden(document.hidden)
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  // Focus management: trap inside the player, restore on exit.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    rootRef.current?.focus()
    return () => {
      document.body.style.overflow = prevOverflow
      try { previous?.focus?.() } catch { /* element gone */ }
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const onControl = !!target?.closest?.("button, a, [role=switch], input")
      if (e.key === "Escape") { e.preventDefault(); exitRef.current(); return }
      if (e.key === "Tab") {
        const nodes = Array.from(rootRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((n) => n.offsetParent !== null)
        if (!nodes.length) { e.preventDefault(); rootRef.current?.focus(); return }
        const first = nodes[0], last = nodes[nodes.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || active === rootRef.current)) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus() }
        return
      }
      if (e.key === "ArrowRight") { e.preventDefault(); go(1) }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1) }
      else if (e.key === " " && !onControl) { e.preventDefault(); go(1) }
      else if ((e.key === "p" || e.key === "P") && !onControl) { e.preventDefault(); setUserPaused((v) => !v) }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go])

  // Pointer: tap thirds, hold to pause, swipe down to exit.
  const press = useRef<{ x: number; y: number; held: boolean; timer: number } | null>(null)
  const isInteractive = (el: EventTarget | null) => !!(el as HTMLElement | null)?.closest?.("button, a, [role=switch], [data-no-tap]")
  const onPointerDown = (e: React.PointerEvent) => {
    if (isInteractive(e.target)) return
    const rec = { x: e.clientX, y: e.clientY, held: false, timer: 0 }
    rec.timer = window.setTimeout(() => { rec.held = true; setHolding(true) }, 220)
    press.current = rec
  }
  const endPress = (e: React.PointerEvent, cancelled = false) => {
    const rec = press.current
    if (!rec) return
    press.current = null
    window.clearTimeout(rec.timer)
    if (rec.held) { setHolding(false); return }
    if (cancelled) return
    const dx = e.clientX - rec.x, dy = e.clientY - rec.y
    if (dy > 110 && dy > Math.abs(dx) * 1.5) { exitRef.current(); return }
    if (Math.abs(dx) < 14 && Math.abs(dy) < 14) {
      const rect = stageRef.current?.getBoundingClientRect()
      if (!rect) return
      go((e.clientX - rect.left) / rect.width < 1 / 3 ? -1 : 1)
    }
  }

  const ctx: CardContext = useMemo(() => ({
    year: story.year, mode: story.mode, edition: story.edition, currency: story.currency, isp: story.isp,
    archetype: story.archetype, publicMode, reduced, index: idx, total, cards: story.cards, onShared,
  }), [story, publicMode, reduced, idx, total, onShared])

  if (!ready || !current) {
    return <div className="fixed inset-0 z-[100] bg-black" />
  }

  const btn = "flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
  const arrow = "hidden h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:flex disabled:opacity-30 disabled:hover:bg-white/15"

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Netily Wrapped ${story.year}`}
      tabIndex={-1}
      className={`fixed inset-0 z-[100] flex select-none items-center justify-center overflow-hidden bg-black outline-none ${paused ? "w-paused" : ""}`}
    >
      {/* Blurred echo of the current palette (desktop) */}
      <AnimatePresence>
        <motion.div
          key={`echo-${idx}`}
          aria-hidden
          className="absolute inset-0"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}
          style={{ background: backgroundFor(current, ctx), filter: "blur(70px) saturate(1.2)", transform: "scale(1.35)" }}
        />
      </AnimatePresence>
      <div aria-hidden className="absolute inset-0 bg-black/40" />

      <div className="relative flex items-center gap-5">
        <button type="button" className={arrow} onClick={() => go(-1)} disabled={idx === 0} aria-label="Previous card">
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div
          ref={stageRef}
          className="relative h-dvh w-screen overflow-hidden bg-black sm:h-[min(calc(100dvh-32px),820px)] sm:w-auto sm:aspect-[9/16] sm:rounded-[28px] sm:shadow-[0_30px_90px_rgba(0,0,0,0.6)]"
          style={{ touchAction: "none", containerType: "inline-size" }}
          onPointerDown={onPointerDown}
          onPointerUp={(e) => endPress(e)}
          onPointerCancel={(e) => endPress(e, true)}
          onPointerLeave={(e) => endPress(e, true)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <AnimatePresence initial={false}>
            <motion.div
              key={`${current.id}-${idx}`}
              className="absolute inset-0"
              initial={reduced ? { opacity: 0 } : { y: "10%", opacity: 0 }}
              animate={reduced ? { opacity: 1 } : { y: 0, opacity: 1, transition: { type: "spring", stiffness: 260, damping: 28 } }}
              exit={reduced ? { opacity: 0 } : { scale: 0.96, opacity: 0, transition: { duration: 0.25 } }}
            >
              <WrappedCardView card={current} ctx={ctx} />
            </motion.div>
          </AnimatePresence>

          {/* Header: progress + controls */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-30"
            style={{ paddingTop: "env(safe-area-inset-top, 0px)", background: "linear-gradient(180deg, rgba(0,0,0,0.38), rgba(0,0,0,0))" }}
          >
            <div className="flex gap-1 px-3 pt-3" aria-hidden>
              {cards.map((c, i) => (
                <div key={`${c.id}-${i}`} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                  <div ref={(el) => { barRefs.current[i] = el }} className="h-full origin-left bg-white" style={{ transform: "scaleX(0)" }} />
                </div>
              ))}
            </div>
            <div className="pointer-events-auto flex items-center justify-between px-3 pt-2">
              {/* Internetily lockup signs every card; drop-shadow keeps it legible on bright card art */}
              <span className="flex min-w-0 items-center gap-2" style={{ filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.45))" }}>
                <WrappedBrand year={story.year} label={chip ? null : "Wrapped"} className="shrink-0 text-[13px]" />
                {chip && (
                  <span title={chip} className="min-w-0 truncate rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white">{chip}</span>
                )}
              </span>
              <div className="ml-2 flex shrink-0 items-center gap-2">
                {headerActions}
                <button type="button" className={btn} onClick={() => setUserPaused((v) => !v)} aria-pressed={userPaused} aria-label={userPaused ? "Resume story" : "Pause story"}>
                  {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
                <button type="button" className={btn} onClick={() => exitRef.current()} aria-label="Close Netily Wrapped">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <button type="button" className={arrow} onClick={() => go(1)} disabled={idx >= total - 1} aria-label="Next card">
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">{cardAriaText(current, ctx)}</div>
    </div>
  )
}
