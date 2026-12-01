"use client"

import React, { useMemo } from "react"
import { motion } from "framer-motion"
import type { CardContext, CustomersCard, PeopleCard } from "@/lib/wrapped/types"
import { compactParts, formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { CountUp, HeroNumber, shuffled, StandardCard, useCard } from "./kit"

/** A grid of dots that light up one by one; `highlight` dots pulse in the accent colour. */
export function DotGrid({ count, highlight = 0, cols = 12, seed = 7 }: { count: number; highlight?: number; cols?: number; seed?: number }) {
  const { ctx, palette } = useCard()
  const lit = Math.max(1, Math.min(count, cols * 8))
  const rows = Math.ceil(lit / cols)
  const order = useMemo(() => shuffled(Array.from({ length: rows * cols }, (_, i) => i), seed), [rows, cols, seed])
  const rank = useMemo(() => {
    const r = new Array<number>(order.length)
    order.forEach((cell, i) => { r[cell] = i })
    return r
  }, [order])
  const accentCells = new Set(order.slice(0, Math.min(highlight, lit)))
  return (
    <div className="flex h-full w-full items-center">
      <div className="grid w-full" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: "2.6cqw" }} aria-hidden>
        {Array.from({ length: rows * cols }, (_, i) => {
          const isLit = rank[i] < lit
          const isAccent = isLit && accentCells.has(i)
          return (
            <motion.div
              key={i}
              initial={ctx.reduced ? false : { opacity: 0, scale: 0.2 }}
              animate={{ opacity: isLit ? 1 : 0.16, scale: 1 }}
              transition={{ delay: 0.15 + (rank[i] / Math.max(lit, 1)) * 1.3, duration: 0.35, type: "spring", stiffness: 300, damping: 18 }}
              style={{ aspectRatio: "1", position: "relative" }}
            >
              {isAccent && !ctx.reduced && (
                <span
                  className="w-anim absolute inset-0 rounded-full"
                  style={{ background: palette.accent, animation: `w-pulse 2.4s ease-out ${(rank[i] % 5) * 0.4}s infinite` }}
                />
              )}
              <span className="absolute inset-0 rounded-full" style={{ background: isAccent ? palette.accent : "rgba(255,255,255,0.92)" }} />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

export function CustomersCardView({ card, ctx }: { card: CustomersCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const peakShare = card.peak_month_count && card.new_customers ? card.peak_month_count / card.new_customers : 0.15
  const lit = Math.min(card.new_customers, 96)
  return (
    <StandardCard
      copy={copy}
      visual={<DotGrid count={card.new_customers} highlight={Math.max(2, Math.round(lit * peakShare))} />}
      hero={
        <HeroNumber len={String(formatInt(card.new_customers)).length + 1} unit={card.new_customers === 1 ? "new customer" : "new customers"}>
          +<CountUp value={card.new_customers} format={(n) => formatInt(n)} />
        </HeroNumber>
      }
    />
  )
}

export function PeopleCardView({ card, ctx }: { card: PeopleCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const p = compactParts(card.total_customers)
  return (
    <StandardCard
      copy={copy}
      visual={<DotGrid count={96} highlight={Math.round((card.new_customers / Math.max(card.total_customers, 1)) * 96)} seed={11} />}
      hero={
        <HeroNumber len={String(p.value).length + (p.suffix ? 3 : 0)} unit="people connected">
          <CountUp value={p.value} format={(n) => n.toLocaleString("en-KE", { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals })} />
          {p.suffix && <span style={{ fontSize: "0.4em", letterSpacing: "-0.01em" }}>{p.suffix}</span>}
        </HeroNumber>
      }
    />
  )
}
