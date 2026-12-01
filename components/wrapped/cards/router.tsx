"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, RouterCard } from "@/lib/wrapped/types"
import { getCopy } from "@/lib/wrapped/copy"
import { HeroText, StandardCard, useCard } from "./kit"

/** A router with blinking LEDs and a small medal. */
function RouterArt() {
  const { ctx, palette } = useCard()
  const leds = [0, 1, 2, 3, 4]
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 220 150" style={{ width: "88cqw", maxHeight: "100%" }} role="img" aria-label="A router with a medal">
        {/* antennas */}
        {[34, 110, 186].map((x, i) => (
          <g key={x}>
            <rect x={x - 3} y={8 + (i === 1 ? 0 : 10)} width={6} height={i === 1 ? 50 : 40} rx={3} fill="#e2e8f0" />
            <circle cx={x} cy={8 + (i === 1 ? 0 : 10)} r={5} fill={palette.accent} />
          </g>
        ))}
        {/* body */}
        <rect x={10} y={66} width={200} height={62} rx={14} fill="#0f172a" stroke="rgba(255,255,255,0.85)" strokeWidth={2.5} />
        <rect x={10} y={66} width={200} height={14} rx={7} fill="rgba(255,255,255,0.12)" />
        {leds.map((i) => (
          <circle
            key={i} cx={34 + i * 22} cy={102} r={5.5}
            fill={i === 4 ? palette.accent : "#4ade80"}
            className="w-anim"
            style={{ animation: `w-blink ${1.1 + i * 0.35}s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={118 + i * 22} y={96} width={16} height={12} rx={2.5} fill="#1e293b" stroke="rgba(255,255,255,0.45)" />
        ))}
        {/* medal */}
        <motion.g
          initial={ctx.reduced ? false : { y: -70, rotate: -25, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 140, damping: 9, delay: 0.9 }} style={{ transformOrigin: "186px 66px" }}
        >
          <path d="M172 58 L186 96 L200 58 Z" fill="#be123c" />
          <circle cx={186} cy={108} r={20} fill={palette.accent} stroke="#fff" strokeWidth={3} />
          <path d="M186 96 l4.2 8.6 9.4 1.2 -6.9 6.5 1.8 9.3 -8.5 -4.6 -8.5 4.6 1.8 -9.3 -6.9 -6.5 9.4 -1.2 Z" fill="#0f172a" />
        </motion.g>
      </svg>
    </div>
  )
}

export function RouterCardView({ card, ctx }: { card: RouterCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const { palette } = useCard()
  return <StandardCard copy={copy} visual={<RouterArt />} hero={<HeroText text={card.name} accent={palette.accent} maxSize={14} />} />
}
