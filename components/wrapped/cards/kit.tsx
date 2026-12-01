"use client"

// Shared building blocks for Netily Wrapped cards.
import React, { createContext, useContext, useEffect, useState } from "react"
import { animate, motion } from "framer-motion"
import type { CardContext } from "@/lib/wrapped/types"
import type { Palette } from "@/lib/wrapped/palettes"
import type { CardCopy } from "@/lib/wrapped/copy"
import type { Parts } from "@/lib/wrapped/format"

export const DISPLAY_FONT = 'var(--font-archivo), var(--font-space-grotesk), "Arial Black", system-ui, sans-serif'
export const BODY_FONT = 'var(--font-space-grotesk), var(--font-manrope), system-ui, sans-serif'

interface CardState { ctx: CardContext; palette: Palette }
const CardStateContext = createContext<CardState | null>(null)
export const CardStateProvider = CardStateContext.Provider

export function useCard(): CardState {
  const v = useContext(CardStateContext)
  if (!v) throw new Error("useCard must be used inside a Wrapped card frame")
  return v
}

/** Deterministic PRNG so visuals are stable between renders. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffled<T>(items: T[], seed: number): T[] {
  const rand = seeded(seed)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export const WRAPPED_CSS = `
@keyframes w-pulse{0%{transform:scale(.55);opacity:.75}100%{transform:scale(1.55);opacity:0}}
@keyframes w-float{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(4%,-5%,0) scale(1.06)}}
@keyframes w-spin{to{transform:rotate(360deg)}}
@keyframes w-blink{0%,100%{opacity:1}50%{opacity:.3}}
@keyframes w-twinkle{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes w-fall{0%{transform:translateY(-130%);opacity:0}12%{opacity:1}100%{transform:translateY(420%);opacity:0}}
@keyframes w-shine{0%{transform:translateX(-140%) skewX(-18deg)}60%,100%{transform:translateX(240%) skewX(-18deg)}}
@keyframes w-beat{0%,60%,100%{transform:scale(1)}12%{transform:scale(1.1)}26%{transform:scale(1)}40%{transform:scale(1.06)}}
@keyframes w-wave{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
@keyframes w-dash{to{stroke-dashoffset:-60}}
@keyframes w-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3%)}}
.w-paused .w-anim,.w-paused .w-anim *{animation-play-state:paused!important}
.w-static .w-anim,.w-static .w-anim *{animation:none!important}
`

/** Film grain overlay (3-4% opacity). */
export function Grain() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        opacity: 0.045,
        mixBlendMode: "overlay",
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.2 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
      }}
    />
  )
}

/** Slowly drifting colour blobs behind the content (transform-only animation). */
export function Blobs({ palette }: { palette: Palette }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="w-anim absolute rounded-full"
        style={{
          width: "90cqw", height: "90cqw", left: "-30cqw", top: "-20cqw",
          background: `radial-gradient(circle, ${palette.accent}33 0%, transparent 68%)`,
          animation: "w-float 14s ease-in-out infinite",
        }}
      />
      <div
        className="w-anim absolute rounded-full"
        style={{
          width: "100cqw", height: "100cqw", right: "-40cqw", bottom: "-30cqw",
          background: `radial-gradient(circle, ${palette.accent}26 0%, transparent 70%)`,
          animation: "w-float 18s ease-in-out -6s infinite",
        }}
      />
    </div>
  )
}

/** Counts from 0 to value with an ease-out; tabular figures; instant under reduced motion. */
export function CountUp({
  value, format, parts, delay = 0.15, duration = 1.2,
}: {
  value?: number
  format?: (n: number) => string
  /** Use with bytesParts / compactParts to count the mantissa and keep the suffix. */
  parts?: Parts
  delay?: number
  duration?: number
}) {
  const { ctx } = useCard()
  const target = parts ? parts.value : (value ?? 0)
  const [v, setV] = useState(ctx.reduced ? target : 0)
  useEffect(() => {
    if (ctx.reduced) { setV(target); return }
    const controls = animate(0, target, { delay, duration, ease: [0.16, 1, 0.3, 1], onUpdate: setV })
    return () => controls.stop()
  }, [target, ctx.reduced, delay, duration])
  const text = parts
    ? `${v.toLocaleString("en-KE", { minimumFractionDigits: parts.decimals, maximumFractionDigits: parts.decimals })}${parts.suffix}`
    : format ? format(v) : Math.round(v).toLocaleString("en-KE")
  return <span style={{ fontVariantNumeric: "tabular-nums lining-nums" }}>{text}</span>
}

/** Words fade/slide in one at a time. */
export function Words({ text, delay = 0.9, className, style }: { text: string; delay?: number; className?: string; style?: React.CSSProperties }) {
  const { ctx } = useCard()
  if (ctx.reduced) return <p className={className} style={style}>{text}</p>
  const words = text.split(" ")
  return (
    <p className={className} style={style}>
      {words.map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          className="inline-block"
          initial={{ opacity: 0, y: "0.45em" }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: delay + i * 0.045, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {w}
          {i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </p>
  )
}

export function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.05 }}
      style={{
        fontFamily: BODY_FONT, fontSize: "3.3cqw", fontWeight: 700, letterSpacing: "0.18em",
        textTransform: "uppercase", color: "rgba(255,255,255,0.9)",
      }}
    >
      {children}
    </motion.p>
  )
}

/** Hero figure: big number (counted up) with an optional unit line beneath. */
export function HeroNumber({ children, len, unit, accent }: { children: React.ReactNode; len: number; unit?: string; accent?: string }) {
  const { ctx } = useCard()
  const size = Math.max(11, Math.min(30, 84 / (Math.max(len, 3) * 0.62)))
  return (
    <motion.div
      initial={ctx.reduced ? false : { opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: "left center" }}
    >
      <div
        style={{
          fontFamily: DISPLAY_FONT, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 0.92,
          fontSize: `${size}cqw`, color: accent ?? "#fff", textShadow: "0 0.4cqw 4cqw rgba(0,0,0,0.25)",
        }}
      >
        {children}
      </div>
      {unit && (
        <div style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: "6.4cqw", marginTop: "1.4cqw", letterSpacing: "-0.01em", color: "#fff" }}>
          {unit}
        </div>
      )}
    </motion.div>
  )
}

/** Hero for text values (moment, router name, archetype title). */
export function HeroText({ text, accent, maxSize = 17 }: { text: string; accent?: string; maxSize?: number }) {
  const { ctx } = useCard()
  const longest = Math.max(...text.split(/\s+/).map((w) => w.length), 4)
  const size = Math.max(8, Math.min(maxSize, 84 / (longest * 0.62), 130 / (text.length * 0.5)))
  return (
    <motion.h2
      initial={ctx.reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      style={{
        fontFamily: DISPLAY_FONT, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 0.98,
        fontSize: `${size}cqw`, color: accent ?? "#fff", textWrap: "balance", overflowWrap: "anywhere",
        textShadow: "0 0.4cqw 4cqw rgba(0,0,0,0.25)",
      }}
    >
      {text}
    </motion.h2>
  )
}

export function BodyLine({ text, delay = 0.9 }: { text: string; delay?: number }) {
  return (
    <Words
      text={text}
      delay={delay}
      style={{ fontFamily: BODY_FONT, fontSize: "5.5cqw", lineHeight: 1.32, fontWeight: 500, color: "#fff", maxWidth: "32ch", marginTop: "3.5cqw" }}
    />
  )
}

export function ExtraLine({ text, delay = 1.6 }: { text: string; delay?: number }) {
  const { ctx } = useCard()
  return (
    <motion.p
      initial={ctx.reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay, duration: 0.6 }}
      style={{
        fontFamily: BODY_FONT, fontSize: "4.3cqw", lineHeight: 1.35, fontWeight: 600, color: "#fff",
        marginTop: "3cqw", padding: "2cqw 3.4cqw", borderRadius: "999px", background: "rgba(0,0,0,0.28)",
        border: "1px solid rgba(255,255,255,0.2)", width: "fit-content", maxWidth: "100%",
      }}
    >
      {text}
    </motion.p>
  )
}

/** Standard card layout: kicker, visual area, hero, sentence, optional extra pill. */
export function StandardCard({
  copy, visual, hero, showExtra = true,
}: { copy: CardCopy; visual?: React.ReactNode; hero: React.ReactNode; showExtra?: boolean }) {
  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{
        paddingTop: "calc(env(safe-area-inset-top, 0px) + 19.5cqw)",
        paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 9cqw)",
        paddingInline: "7cqw",
      }}
    >
      <Kicker>{copy.kicker}</Kicker>
      <div className="relative min-h-0 flex-1" style={{ marginBlock: "2cqw" }}>{visual}</div>
      {hero}
      <BodyLine text={copy.line} />
      {showExtra && copy.extra && <ExtraLine text={copy.extra} />}
    </div>
  )
}

export function Check({ size = 24, stroke = "#064e3b" }: { size?: number; stroke?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={stroke} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
