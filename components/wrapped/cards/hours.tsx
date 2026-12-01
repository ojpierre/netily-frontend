"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, HoursCard } from "@/lib/wrapped/types"
import { compactParts } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { CountUp, HeroNumber, StandardCard, useCard } from "./kit"

/** A clock whose hands spin faster and faster until they blur into a ring. */
function SpinningClock() {
  const { ctx, palette } = useCard()
  const ticks = Array.from({ length: 12 }, (_, i) => i)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="-60 -60 120 120" style={{ height: "100%", maxHeight: "66cqw", aspectRatio: "1" }} role="img" aria-label="A clock spinning faster and faster">
        <circle r={52} fill="rgba(0,0,0,0.28)" stroke="rgba(255,255,255,0.9)" strokeWidth={2.5} />
        {ticks.map((i) => (
          <line key={i} x1={0} y1={-44} x2={0} y2={i % 3 === 0 ? -37 : -40} stroke="#fff" strokeWidth={i % 3 === 0 ? 3 : 1.6} strokeLinecap="round" transform={`rotate(${i * 30})`} />
        ))}
        {/* blur ring appears as the hands reach full speed */}
        <motion.circle
          r={30} fill="none" stroke={palette.accent} strokeWidth={5} strokeDasharray="10 6" strokeLinecap="round"
          initial={ctx.reduced ? false : { opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 2.4, duration: 1 }}
          className="w-anim" style={{ animation: "w-spin 1.8s linear infinite", transformOrigin: "center", transformBox: "fill-box" }}
        />
        <motion.g
          initial={ctx.reduced ? false : { rotate: 0 }} animate={{ rotate: ctx.reduced ? 40 : 360 * 14 }}
          transition={{ duration: 3.4, delay: 0.2, ease: [0.55, 0, 1, 0.6] }} style={{ transformOrigin: "0px 0px" }}
        >
          <line x1={0} y1={4} x2={0} y2={-34} stroke={palette.accent} strokeWidth={3.2} strokeLinecap="round" />
        </motion.g>
        <motion.g
          initial={ctx.reduced ? false : { rotate: 0 }} animate={{ rotate: ctx.reduced ? 250 : 360 * 1.2 }}
          transition={{ duration: 3.4, delay: 0.2, ease: [0.55, 0, 1, 0.6] }} style={{ transformOrigin: "0px 0px" }}
        >
          <line x1={0} y1={3} x2={0} y2={-23} stroke="#fff" strokeWidth={4.4} strokeLinecap="round" />
        </motion.g>
        <circle r={4} fill="#fff" />
      </svg>
    </div>
  )
}

export function HoursCardView({ card, ctx }: { card: HoursCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const p = compactParts(card.hours)
  return (
    <StandardCard
      copy={copy}
      visual={<SpinningClock />}
      hero={
        <HeroNumber len={String(p.value).length + (p.suffix ? 3 : 0)} unit="hours online">
          <CountUp value={p.value} format={(n) => n.toLocaleString("en-KE", { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals })} />
          {p.suffix && <span style={{ fontSize: "0.4em", letterSpacing: "-0.01em" }}>{p.suffix}</span>}
        </HeroNumber>
      }
    />
  )
}
