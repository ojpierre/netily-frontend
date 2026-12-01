"use client"

import React, { useState } from "react"
import { motion } from "framer-motion"
import type { CardContext, IntroCard } from "@/lib/wrapped/types"
import { getCopy } from "@/lib/wrapped/copy"
import { BODY_FONT, DISPLAY_FONT, HeroNumber, StandardCard, useCard } from "./kit"

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "N"
}

/** ISP logo (or monogram fallback) in a round badge. */
export function IspMark({ ctx, size }: { ctx: CardContext; size: string }) {
  const [failed, setFailed] = useState(false)
  const url = ctx.isp.logo_url
  return (
    <div
      className="relative flex items-center justify-center overflow-hidden rounded-full"
      style={{ width: size, height: size, background: "rgba(255,255,255,0.96)", boxShadow: "0 2cqw 8cqw rgba(0,0,0,0.35)" }}
    >
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={`${ctx.isp.name} logo`} onError={() => setFailed(true)} className="h-[72%] w-[72%] object-contain" />
      ) : (
        <span style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: `calc(${size} * 0.38)`, color: "#1e1b4b", letterSpacing: "-0.04em" }}>
          {ctx.mode === "platform" ? "N" : initials(ctx.isp.name)}
        </span>
      )}
    </div>
  )
}

export function IntroCardView({ ctx }: { card: IntroCard; ctx: CardContext }) {
  const { palette } = useCard()
  const copy = getCopy({ id: "intro" }, ctx)!
  const strands = Array.from({ length: 14 }, (_, i) => i)
  const visual = (
    <div className="relative flex h-full w-full items-center justify-center">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-anim absolute rounded-full"
          style={{
            width: "62cqw", height: "62cqw", border: `0.7cqw solid ${palette.accent}`,
            animation: `w-pulse 3.6s ease-out ${i * 1.2}s infinite`,
            ...(ctx.reduced ? { opacity: 0.55 - i * 0.15, transform: `scale(${0.9 + i * 0.22})` } : {}),
          }}
        />
      ))}
      <svg viewBox="-100 -100 200 200" className="absolute" style={{ width: "86cqw", height: "86cqw" }} aria-hidden>
        {strands.map((i) => {
          const a = (i / strands.length) * Math.PI * 2
          return (
            <motion.line
              key={i}
              x1={Math.cos(a) * 50} y1={Math.sin(a) * 50} x2={Math.cos(a) * 92} y2={Math.sin(a) * 92}
              stroke={palette.accent} strokeWidth={1.2} strokeLinecap="round" strokeDasharray="6 8"
              initial={ctx.reduced ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.7 }}
              transition={{ delay: 0.5 + i * 0.05, duration: 0.8 }}
            />
          )
        })}
      </svg>
      <motion.div initial={ctx.reduced ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 20, delay: 0.1 }}>
        <IspMark ctx={ctx} size="34cqw" />
      </motion.div>
    </div>
  )
  return (
    <StandardCard
      copy={copy}
      visual={visual}
      hero={
        <div style={{ fontFamily: BODY_FONT }}>
          <HeroNumber len={4} accent={palette.accent}>{ctx.year}</HeroNumber>
        </div>
      }
    />
  )
}
