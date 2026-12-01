"use client"

import React, { useMemo } from "react"
import { motion } from "framer-motion"
import type { CardContext, PeakCard } from "@/lib/wrapped/types"
import { formatInt, formatMoment } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { BODY_FONT, CountUp, DISPLAY_FONT, seeded, StandardCard, useCard } from "./kit"

const BUILDINGS: [number, number, number][] = [
  [4, 34, 78], [42, 28, 112], [74, 40, 90], [118, 30, 132], [152, 38, 100], [194, 26, 120], [224, 36, 84], [264, 32, 104],
]

/** Night skyline; windows light up as the concurrent count climbs. */
function Skyline({ concurrent }: { concurrent: number }) {
  const { ctx } = useCard()
  const windows = useMemo(() => {
    const out: { x: number; y: number }[] = []
    BUILDINGS.forEach(([x, w, h]) => {
      for (let cy = 160 - h + 8; cy < 150; cy += 10) {
        for (let cx = x + 5; cx < x + w - 5; cx += 9) out.push({ x: cx, y: cy })
      }
    })
    return out
  }, [])
  const order = useMemo(() => {
    const rand = seeded(42)
    return windows.map((_, i) => ({ i, r: rand() }))
  }, [windows])
  const litFraction = Math.min(0.9, 0.55 + Math.min(concurrent, 800) / 2400)
  const stars = useMemo(() => { const rand = seeded(9); return Array.from({ length: 16 }, () => ({ x: rand() * 300, y: rand() * 55, r: 0.5 + rand() * 0.9 })) }, [])
  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 300 160" className="absolute inset-x-0 bottom-0 w-full" preserveAspectRatio="xMidYMax meet" style={{ maxHeight: "100%" }} role="img" aria-label="A city skyline at night with windows lighting up">
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="w-anim" style={{ animation: `w-twinkle ${3 + (i % 4)}s ease-in-out ${i * 0.3}s infinite` }} opacity={0.8} />
        ))}
        <circle cx={256} cy={26} r={11} fill="#fef3c7" />
        <circle cx={261} cy={23} r={10} fill="#0b1437" opacity={0.9} />
        {BUILDINGS.map(([x, w, h], i) => (
          <rect key={i} x={x} y={160 - h} width={w} height={h} rx={2} fill="rgba(6,8,28,0.82)" stroke="rgba(255,255,255,0.12)" />
        ))}
        {windows.map((w, i) => {
          const lit = order[i].r < litFraction
          const twinkle = lit && i % 7 === 0
          return (
            <motion.rect
              key={i} x={w.x} y={w.y} width={4.6} height={6} rx={0.8}
              initial={ctx.reduced ? false : { opacity: 0.12 }}
              animate={{ opacity: lit ? 1 : 0.12 }}
              transition={{ delay: 0.3 + order[i].r * 2.2, duration: 0.3 }}
              fill={lit ? "#fde68a" : "#94a3b8"}
              className={twinkle ? "w-anim" : undefined}
              style={twinkle ? { animation: `w-twinkle ${4 + (i % 3)}s ease-in-out ${(i % 5) * 0.6}s infinite` } : undefined}
            />
          )
        })}
      </svg>
      <div className="absolute right-0 top-0 rounded-full" style={{ background: "rgba(0,0,0,0.38)", border: "1px solid rgba(255,255,255,0.25)", padding: "1.6cqw 4cqw", fontFamily: BODY_FONT, color: "#fff", fontWeight: 800, fontSize: "5cqw" }}>
        <CountUp value={concurrent} format={(n) => formatInt(n)} /> online
      </div>
    </div>
  )
}

export function PeakCardView({ card, ctx }: { card: PeakCard; ctx: CardContext }) {
  const { palette } = useCard()
  const copy = getCopy(card, ctx)!
  const [day, time] = formatMoment(card.at).split(" · ")
  return (
    <StandardCard
      copy={copy}
      visual={<Skyline concurrent={card.concurrent} />}
      hero={
        <motion.div initial={ctx.reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6 }}>
          <div style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: "6.6cqw", color: "#fff" }}>{day}</div>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: "22cqw", letterSpacing: "-0.03em", lineHeight: 0.95, color: palette.accent }}>{time}</div>
        </motion.div>
      }
    />
  )
}
