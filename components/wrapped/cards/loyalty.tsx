"use client"

import React, { useMemo } from "react"
import { motion } from "framer-motion"
import type { CardContext, LoyaltyCard } from "@/lib/wrapped/types"
import { getCopy } from "@/lib/wrapped/copy"
import { CountUp, HeroNumber, HeroText, StandardCard, useCard } from "./kit"

/** A heart made of connection lines that beats. */
function ConnectedHeart() {
  const { ctx, palette } = useCard()
  const nodes = useMemo(() => {
    const n = 26
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2
      const x = 16 * Math.pow(Math.sin(t), 3)
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
      return { x: x * 5.2, y: y * 5.2 + 4 }
    })
  }, [])
  const chords = useMemo(() => {
    const out: [number, number][] = []
    nodes.forEach((_, i) => { [1, 5, 9].forEach((k) => out.push([i, (i + k) % nodes.length])) })
    return out
  }, [nodes])
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="-100 -100 200 190" style={{ height: "100%", maxHeight: "74cqw", aspectRatio: "200/190" }} role="img" aria-label="A heart made of connection lines">
        <g className="w-anim" style={{ transformOrigin: "0px 0px", animation: "w-beat 2.2s ease-in-out infinite" }}>
          {chords.map(([a, b], i) => (
            <motion.line
              key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y}
              stroke="#fff" strokeWidth={0.7} strokeOpacity={0.55}
              initial={ctx.reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2 + i * 0.015, duration: 0.7 }}
            />
          ))}
          <motion.path
            d={`M${nodes.map((p) => `${p.x} ${p.y}`).join(" L")} Z`} fill="rgba(255,255,255,0.08)" stroke={palette.accent} strokeWidth={2.6} strokeLinejoin="round"
            initial={ctx.reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, delay: 0.1 }}
          />
          {nodes.map((p, i) => (
            <motion.circle key={i} cx={p.x} cy={p.y} r={3.2} fill="#fff" initial={ctx.reduced ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + i * 0.03, type: "spring", stiffness: 300, damping: 14 }} />
          ))}
        </g>
      </svg>
    </div>
  )
}

export function LoyaltyCardView({ card, ctx }: { card: LoyaltyCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  return (
    <StandardCard
      copy={copy}
      visual={<ConnectedHeart />}
      hero={
        card.repeat_rate != null ? (
          <HeroNumber len={3}>
            <CountUp value={card.repeat_rate} format={(n) => `${Math.round(n)}%`} />
          </HeroNumber>
        ) : (
          <HeroText text={copy.hero} />
        )
      }
    />
  )
}
