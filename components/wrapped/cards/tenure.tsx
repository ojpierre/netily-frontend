"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, TenureCard } from "@/lib/wrapped/types"
import { formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { CountUp, HeroNumber, StandardCard, useCard } from "./kit"

export function TenureCardView({ card, ctx }: { card: TenureCard; ctx: CardContext }) {
  const { palette } = useCard()
  const copy = getCopy(card, ctx)!
  const cols = 14
  const tiles = Math.max(7, Math.min(140, card.days))
  const rows = Math.ceil(tiles / cols)
  const visual = (
    <div className="flex h-full w-full items-center">
      <div className="grid w-full" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: "1.1cqw" }} role="img" aria-label={`${card.days} days on Netily`}>
        {Array.from({ length: rows * cols }, (_, i) => {
          const filled = i < tiles
          const last = i === tiles - 1
          return (
            <motion.div
              key={i}
              initial={ctx.reduced ? false : { opacity: 0, scale: 0.4 }}
              animate={{ opacity: filled ? 1 : 0.14, scale: 1 }}
              transition={{ delay: 0.2 + i * 0.012, duration: 0.3 }}
              style={{
                aspectRatio: "1", borderRadius: "1cqw",
                background: last ? palette.accent : filled ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.3)",
                boxShadow: last ? `0 0 3cqw ${palette.accent}` : undefined,
              }}
            />
          )
        })}
      </div>
    </div>
  )
  return (
    <StandardCard
      copy={copy}
      visual={visual}
      hero={
        <HeroNumber len={String(formatInt(card.days)).length} unit={card.days === 1 ? "day" : "days"}>
          <CountUp value={card.days} format={(n) => formatInt(n)} />
        </HeroNumber>
      }
    />
  )
}
