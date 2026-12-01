"use client"

import React from "react"
import { motion } from "framer-motion"
import type { ArchetypeCard, CardContext } from "@/lib/wrapped/types"
import { emblemFor } from "@/lib/wrapped/emblems"
import type { Palette } from "@/lib/wrapped/palettes"
import { getCopy } from "@/lib/wrapped/copy"
import { HeroText, StandardCard, useCard } from "./kit"

const toneColor = (tone: "light" | "accent" | "dim", accent: string) =>
  tone === "light" ? "#ffffff" : tone === "accent" ? accent : "rgba(255,255,255,0.4)"

export function Emblem({ id, palette, size = "100%" }: { id: string; palette: Palette; size?: string }) {
  return (
    <svg viewBox="0 0 100 100" style={{ width: size, height: size }} aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round">
      {emblemFor(id).map((p, i) =>
        p.kind === "fill" ? (
          <path key={i} d={p.d} fill={toneColor(p.tone, palette.accent)} />
        ) : (
          <path key={i} d={p.d} stroke={toneColor(p.tone, palette.accent)} strokeWidth={p.width ?? 4} />
        )
      )}
    </svg>
  )
}

/** Trading-card presentation for the ISP personality. */
export function TradingCard({ id, palette, title, year }: { id: string; palette: Palette; title: string; year: number }) {
  const { ctx } = useCard()
  return (
    <div className="flex h-full w-full items-center justify-center" style={{ perspective: "1000px" }}>
      <motion.div
        initial={ctx.reduced ? false : { rotateY: -80, rotateZ: -6, opacity: 0, scale: 0.8 }}
        animate={{ rotateY: 0, rotateZ: -2, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 110, damping: 13, delay: 0.15 }}
        className="relative overflow-hidden"
        style={{
          height: "100%", maxHeight: "84cqw", aspectRatio: "3 / 4", borderRadius: "5cqw", padding: "1.2cqw",
          background: `linear-gradient(145deg, ${palette.accent}, #ffffff 45%, ${palette.accent})`,
          boxShadow: "0 5cqw 12cqw rgba(0,0,0,0.5)",
        }}
      >
        <div
          className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden"
          style={{ borderRadius: "4cqw", background: `linear-gradient(170deg, ${palette.a}, ${palette.b})`, padding: "4cqw" }}
        >
          <div className="flex w-full items-center justify-between" style={{ fontSize: "3cqw", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#fff" }}>
            <span>Netily Wrapped</span>
            <span>{year}</span>
          </div>
          <div style={{ width: "58%", filter: `drop-shadow(0 0 4cqw ${palette.accent}88)` }}>
            <Emblem id={id} palette={palette} />
          </div>
          <div className="flex flex-col items-center" style={{ gap: "1cqw" }}>
            <div className="flex" style={{ gap: "1cqw" }} aria-hidden>
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} style={{ width: "2.6cqw", height: "2.6cqw", background: palette.accent, clipPath: "polygon(50% 0, 62% 36%, 100% 38%, 70% 60%, 80% 100%, 50% 76%, 20% 100%, 30% 60%, 0 38%, 38% 36%)" }} />
              ))}
            </div>
            <span style={{ fontSize: "3.2cqw", fontWeight: 800, color: "#fff", textAlign: "center", letterSpacing: "0.04em" }}>{title}</span>
          </div>
          <span
            className="w-anim pointer-events-none absolute inset-y-0 left-0"
            style={{ width: "40%", background: "linear-gradient(100deg, transparent, rgba(255,255,255,0.28), transparent)", animation: "w-shine 4.5s ease-in-out 1.2s infinite", opacity: ctx.reduced ? 0 : 1 }}
          />
        </div>
      </motion.div>
    </div>
  )
}

export function ArchetypeCardView({ card, ctx }: { card: ArchetypeCard; ctx: CardContext }) {
  const { palette } = useCard()
  const copy = getCopy(card, ctx)
  if (!copy || !ctx.archetype) return null
  return (
    <StandardCard
      copy={copy}
      visual={<TradingCard id={ctx.archetype.id} palette={palette} title={ctx.archetype.title} year={ctx.year} />}
      hero={<HeroText text={ctx.archetype.title} accent={palette.accent} maxSize={13} />}
    />
  )
}
