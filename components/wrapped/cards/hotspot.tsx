"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, HotspotCard } from "@/lib/wrapped/types"
import { formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { BODY_FONT, CountUp, DISPLAY_FONT, HeroNumber, StandardCard, useCard } from "./kit"

function WifiMark({ size, color }: { size: string; color: string }) {
  return (
    <svg viewBox="0 0 100 80" style={{ width: size }} aria-hidden fill="none" stroke={color} strokeWidth={9} strokeLinecap="round">
      <path d="M8 30 A60 60 0 0 1 92 30" />
      <path d="M22 46 A40 40 0 0 1 78 46" />
      <path d="M36 62 A20 20 0 0 1 64 62" />
      <circle cx={50} cy={74} r={4} fill={color} stroke="none" />
    </svg>
  )
}

/** Plan card spinning in and stamped "Fan favourite". */
function PlanCard({ plan, currency }: { plan: NonNullable<HotspotCard["top_plan"]>; currency: string }) {
  const { ctx, palette } = useCard()
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ perspective: "1200px" }}>
      <motion.div
        initial={ctx.reduced ? false : { rotateY: 100, opacity: 0, scale: 0.8 }}
        animate={{ rotateY: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.15 }}
        className="relative"
        style={{
          width: "66cqw", padding: "5cqw", borderRadius: "5cqw", color: "#fff",
          background: "linear-gradient(150deg, rgba(255,255,255,0.22), rgba(255,255,255,0.07))",
          border: "1px solid rgba(255,255,255,0.4)", boxShadow: "0 4cqw 10cqw rgba(0,0,0,0.35)", backdropFilter: "blur(6px)",
        }}
      >
        <div className="flex items-center justify-between">
          <span style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: "3.4cqw", letterSpacing: "0.14em", textTransform: "uppercase" }}>Wi-Fi plan</span>
          <WifiMark size="8cqw" color="#fff" />
        </div>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: "11cqw", letterSpacing: "-0.03em", marginTop: "3cqw", lineHeight: 1 }}>{plan.name}</div>
        <div style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: "6.6cqw", marginTop: "1.5cqw" }}>
          {currency} {formatInt(plan.price)}
        </div>
        <motion.div
          initial={ctx.reduced ? false : { scale: 2.6, rotate: -2, opacity: 0 }}
          animate={{ scale: 1, rotate: -12, opacity: 1 }}
          transition={{ delay: 1.1, type: "spring", stiffness: 380, damping: 16 }}
          className="absolute"
          style={{
            right: "-4cqw", bottom: "-5cqw", padding: "1.6cqw 3.6cqw", border: `0.9cqw solid ${palette.accent}`, borderRadius: "2.4cqw",
            color: palette.accent, background: "rgba(5,8,25,0.82)", fontFamily: DISPLAY_FONT, fontWeight: 900,
            fontSize: "5.4cqw", letterSpacing: "0.04em", textTransform: "uppercase", transformOrigin: "center",
          }}
        >
          Fan favourite
        </motion.div>
      </motion.div>
    </div>
  )
}

export function HotspotCardView({ card, ctx }: { card: HotspotCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const showPlan = ctx.mode === "owner" && card.top_plan
  const visual = showPlan ? (
    <PlanCard plan={card.top_plan!} currency={ctx.currency} />
  ) : (
    <div className="flex h-full w-full items-center justify-center">
      <motion.div initial={ctx.reduced ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 14 }}>
        <WifiMark size="52cqw" color="#fff" />
      </motion.div>
    </div>
  )
  return (
    <StandardCard
      copy={copy}
      visual={visual}
      hero={
        <HeroNumber len={String(formatInt(card.sessions)).length} unit={card.sessions === 1 ? "hotspot session" : "hotspot sessions"}>
          <CountUp value={card.sessions} format={(n) => formatInt(n)} />
        </HeroNumber>
      }
    />
  )
}
