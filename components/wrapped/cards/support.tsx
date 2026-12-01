"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, SupportCard } from "@/lib/wrapped/types"
import { formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { Check, CountUp, HeroNumber, StandardCard, useCard } from "./kit"

/** Speech bubbles that turn into ticks. */
function Bubbles() {
  const { ctx, palette } = useCard()
  const rows = [
    { side: "left", w: "58%" },
    { side: "right", w: "50%" },
    { side: "left", w: "64%" },
    { side: "right", w: "44%" },
  ]
  return (
    <div className="flex h-full w-full flex-col justify-center" style={{ gap: "3.4cqw" }} aria-hidden>
      {rows.map((r, i) => {
        const delay = 0.2 + i * 0.55
        const right = r.side === "right"
        return (
          <motion.div
            key={i}
            initial={ctx.reduced ? false : { scale: 0.4, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ delay, type: "spring", stiffness: 260, damping: 18 }}
            className="relative flex items-center"
            style={{ alignSelf: right ? "flex-end" : "flex-start", width: r.w, transformOrigin: right ? "right bottom" : "left bottom" }}
          >
            <motion.div
              className="flex w-full items-center justify-between"
              initial={ctx.reduced ? false : { background: "rgba(255,255,255,0.92)" }}
              animate={{ background: palette.accent }}
              transition={{ delay: delay + 0.7, duration: 0.4 }}
              style={{ borderRadius: right ? "5cqw 5cqw 1.2cqw 5cqw" : "5cqw 5cqw 5cqw 1.2cqw", padding: "3cqw 4cqw", minHeight: "11cqw" }}
            >
              <span className="block h-[1.6cqw] rounded-full" style={{ width: "60%", background: "rgba(15,23,42,0.45)" }} />
              <motion.span
                initial={ctx.reduced ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: delay + 0.8, type: "spring", stiffness: 380, damping: 14 }}
                className="flex items-center justify-center rounded-full" style={{ width: "7cqw", height: "7cqw", background: "#0f172a" }}
              >
                <Check size={16} stroke={palette.accent} />
              </motion.span>
            </motion.div>
          </motion.div>
        )
      })}
    </div>
  )
}

export function SupportCardView({ card, ctx }: { card: SupportCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  return (
    <StandardCard
      copy={copy}
      visual={<Bubbles />}
      hero={
        <HeroNumber len={String(formatInt(card.resolved)).length} unit={card.resolved === 1 ? "ticket resolved" : "tickets resolved"}>
          <CountUp value={card.resolved} format={(n) => formatInt(n)} />
        </HeroNumber>
      }
    />
  )
}
