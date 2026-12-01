"use client"

import React, { useMemo } from "react"
import { motion } from "framer-motion"
import type { CardContext, FastestGrowingCard, IspsCard, TownsCard } from "@/lib/wrapped/types"
import { formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { BODY_FONT, CountUp, HeroNumber, HeroText, seeded, StandardCard, useCard } from "./kit"

/** A constellation of nodes (one per ISP, capped) that connect up. */
function Constellation({ count, fresh }: { count: number; fresh: number }) {
  const { ctx, palette } = useCard()
  const nodes = useMemo(() => {
    const rand = seeded(21)
    const n = Math.max(6, Math.min(count, 48))
    return Array.from({ length: n }, (_, i) => {
      const a = rand() * Math.PI * 2
      const r = 14 + Math.sqrt(rand()) * 44
      return { x: 60 + Math.cos(a) * r * 1.1, y: 60 + Math.sin(a) * r * 0.9, i }
    })
  }, [count])
  const links = useMemo(() => {
    const out: [number, number][] = []
    nodes.forEach((a, i) => {
      const near = nodes
        .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 }))
        .filter((o) => o.j !== i)
        .sort((p, q) => p.d - q.d)
        .slice(0, 2)
      near.forEach((o) => { if (i < o.j) out.push([i, o.j]) })
    })
    return out
  }, [nodes])
  const freshN = Math.min(nodes.length, Math.max(1, Math.round((fresh / Math.max(count, 1)) * nodes.length)))
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 120 120" style={{ height: "100%", maxHeight: "78cqw", aspectRatio: "1" }} role="img" aria-label="A network of ISPs">
        {links.map(([a, b], i) => (
          <motion.line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke="rgba(255,255,255,0.5)" strokeWidth={0.5}
            initial={ctx.reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6 + i * 0.02, duration: 0.6 }} />
        ))}
        {nodes.map((p, i) => {
          const isFresh = i >= nodes.length - freshN
          return (
            <motion.circle key={i} cx={p.x} cy={p.y} r={isFresh ? 2.6 : 1.9} fill={isFresh ? palette.accent : "#fff"}
              initial={ctx.reduced ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.1 + i * 0.025, type: "spring", stiffness: 300, damping: 14 }} />
          )
        })}
      </svg>
    </div>
  )
}

export function IspsCardView({ card, ctx }: { card: IspsCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  return (
    <StandardCard
      copy={copy}
      visual={<Constellation count={card.total} fresh={card.new_this_year} />}
      hero={
        <HeroNumber len={String(card.total).length} unit="ISPs on Netily">
          <CountUp value={card.total} format={(n) => formatInt(n)} />
        </HeroNumber>
      }
    />
  )
}

function Bars({ rows, max }: { rows: { key: string; label: string; value: number; right: string }[]; max: number }) {
  const { ctx, palette } = useCard()
  return (
    <div className="flex h-full w-full flex-col justify-center" style={{ gap: "2.4cqw" }}>
      {rows.map((r, i) => (
        <div key={r.key} className="flex items-center" style={{ gap: "3cqw", fontFamily: BODY_FONT }}>
          <span className="shrink-0 truncate text-right" style={{ width: "25cqw", fontWeight: 700, fontSize: "3.8cqw", color: "#fff" }}>{r.label}</span>
          <div className="relative flex-1" style={{ height: "5.6cqw", background: "rgba(0,0,0,0.3)", borderRadius: "999px" }}>
            <motion.div
              initial={ctx.reduced ? false : { width: 0 }} animate={{ width: `${Math.max(6, (r.value / Math.max(max, 1)) * 100)}%` }}
              transition={{ delay: 0.3 + i * 0.08, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              style={{ height: "100%", borderRadius: "999px", background: i === 0 ? palette.accent : "rgba(255,255,255,0.88)" }}
            />
          </div>
          <span className="shrink-0" style={{ width: "11cqw", fontWeight: 800, fontSize: "3.8cqw", color: "#fff", fontVariantNumeric: "tabular-nums" }}>{r.right}</span>
        </div>
      ))}
    </div>
  )
}

export function TownsCardView({ card, ctx }: { card: TownsCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const rows = card.towns.slice(0, 7).map((t) => ({ key: t.name, label: t.name, value: t.isps, right: String(t.isps) }))
  return (
    <StandardCard
      copy={copy}
      visual={<Bars rows={rows} max={rows[0]?.value ?? 1} />}
      hero={
        <HeroNumber len={String(card.towns.length).length + 2} unit="with ISPs on Netily">
          <CountUp value={card.towns.length} format={(n) => `${Math.round(n)}`} />
        </HeroNumber>
      }
    />
  )
}

export function FastestGrowingCardView({ card, ctx }: { card: FastestGrowingCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const { palette } = useCard()
  const rows = card.isps.slice(0, 5).map((s, i) => ({
    key: `${i}`,
    label: ctx.publicMode ? `ISP ${i + 1}` : s.name,
    value: s.new_customers,
    right: s.growth ? `${s.growth.toFixed(1)}×` : `+${formatInt(s.new_customers)}`,
  }))
  return (
    <StandardCard
      copy={copy}
      visual={<Bars rows={rows} max={rows[0]?.value ?? 1} />}
      hero={
        <HeroText text={copy.hero} accent={palette.accent} maxSize={ctx.publicMode ? 13 : 12} />
      }
      showExtra={false}
    />
  )
}
