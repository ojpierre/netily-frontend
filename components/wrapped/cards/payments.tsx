"use client"

import React, { useMemo } from "react"
import { motion } from "framer-motion"
import type { CardContext, PaymentsCard } from "@/lib/wrapped/types"
import { formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { Check, CountUp, HeroNumber, seeded, StandardCard, useCard } from "./kit"

const GREEN = "#4ade80"

/** Confirmation ticks rain down and stack into a tower. */
function TickTower() {
  const { ctx } = useCard()
  const rows = [1, 2, 3, 4, 5]
  const items = useMemo(() => {
    const out: { row: number; col: number; n: number }[] = []
    let n = 0
    rows.forEach((count, r) => { for (let c = 0; c < count; c++) out.push({ row: r, col: c, n: n++ }) })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const rand = useMemo(() => seeded(5), [])
  const rain = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ left: 4 + rand() * 88, delay: rand() * 3, dur: 2.4 + rand() * 1.4, i })), [rand])
  const size = 11.5 // cqw
  return (
    <div className="relative h-full w-full overflow-hidden">
      {!ctx.reduced && rain.map((d) => (
        <span key={d.i} className="w-anim absolute rounded-full" style={{ left: `${d.left}%`, top: 0, width: "3cqw", height: "3cqw", background: GREEN, opacity: 0.0, animation: `w-fall ${d.dur}s linear ${d.delay}s infinite` }} />
      ))}
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center" style={{ gap: "1.2cqw" }}>
        {rows.map((count, r) => (
          <div key={r} className="flex" style={{ gap: "1.2cqw" }}>
            {Array.from({ length: count }, (_, c) => {
              const item = items.find((x) => x.row === r && x.col === c)!
              const order = rows.length * 5 - item.n
              return (
                <motion.div
                  key={c}
                  initial={ctx.reduced ? false : { y: "-70cqw", opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 180, damping: 16, delay: 0.25 + (items.length - 1 - item.n) * 0.07 + order * 0 }}
                  className="flex items-center justify-center rounded-full"
                  style={{ width: `${size}cqw`, height: `${size}cqw`, background: GREEN, boxShadow: "0 0 5cqw rgba(74,222,128,0.5)" }}
                >
                  <Check size={24} stroke="#052e16" />
                </motion.div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export function PaymentsCardView({ card, ctx }: { card: PaymentsCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  return (
    <StandardCard
      copy={copy}
      visual={<TickTower />}
      hero={
        <HeroNumber len={String(formatInt(card.count)).length} unit={card.count === 1 ? "payment" : "payments"}>
          <CountUp value={card.count} format={(n) => formatInt(n)} />
        </HeroNumber>
      }
    />
  )
}
