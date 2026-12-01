"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, DataCard } from "@/lib/wrapped/types"
import { bytesParts, formatCompact, formatInt } from "@/lib/wrapped/format"
import { getCopy } from "@/lib/wrapped/copy"
import { BODY_FONT, CountUp, HeroNumber, StandardCard, useCard } from "./kit"

function Chip({ big, small }: { big: string; small: string }) {
  return (
    <div className="flex-1 text-center" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "3cqw", padding: "2cqw 1cqw", fontFamily: BODY_FONT }}>
      <div style={{ fontWeight: 800, fontSize: "5.2cqw", color: "#fff", fontVariantNumeric: "tabular-nums" }}>{big}</div>
      <div style={{ fontSize: "3.1cqw", color: "rgba(255,255,255,0.88)", fontWeight: 600 }}>{small}</div>
    </div>
  )
}

/** A tank filling up as packets stream in from above. */
function Tank({ platform }: { platform: boolean }) {
  const { ctx, palette } = useCard()
  const packets = Array.from({ length: 9 }, (_, i) => i)
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative h-full" style={{ width: "52cqw", maxHeight: "62cqw" }} aria-hidden>
        {/* packets */}
        <div className="absolute left-0 right-0 top-0 overflow-hidden" style={{ height: "100%" }}>
          {packets.map((i) => (
            <span
              key={i}
              className="w-anim absolute rounded-sm"
              style={{
                left: `${8 + ((i * 37) % 80)}%`, top: 0, width: "3.4cqw", height: "3.4cqw",
                background: palette.accent, opacity: ctx.reduced ? 0 : 1,
                animation: `w-fall ${2.2 + (i % 3) * 0.5}s linear ${i * 0.33}s infinite`,
              }}
            />
          ))}
        </div>
        {/* tank */}
        <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height: "82%", border: "0.8cqw solid rgba(255,255,255,0.9)", borderRadius: "3cqw 3cqw 6cqw 6cqw", background: "rgba(0,0,0,0.25)" }}>
          <motion.div
            className="absolute inset-x-0 bottom-0"
            initial={ctx.reduced ? false : { height: "0%" }}
            animate={{ height: platform ? "92%" : "84%" }}
            transition={{ duration: 2.2, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            style={{ background: `linear-gradient(180deg, ${palette.accent}, ${palette.accent}99)` }}
          >
            <div className="w-anim absolute -top-[2.2cqw] left-0 flex" style={{ width: "200%", animation: "w-wave 4s linear infinite" }}>
              {[0, 1].map((k) => (
                <svg key={k} viewBox="0 0 100 10" preserveAspectRatio="none" style={{ width: "50%", height: "4.4cqw" }}>
                  <path d="M0 5 Q12.5 0 25 5 T50 5 T75 5 T100 5 V10 H0 Z" fill={palette.accent} />
                </svg>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export function DataCardView({ card, ctx }: { card: DataCard; ctx: CardContext }) {
  const copy = getCopy(card, ctx)!
  const p = bytesParts(card.bytes)
  const visual = (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1"><Tank platform={ctx.mode === "platform"} /></div>
      <div className="flex gap-[2cqw]" style={{ marginTop: "2cqw" }}>
        <Chip big={formatInt(card.matches)} small="HD matches" />
        <Chip big={formatCompact(card.youtube_hours)} small="hrs YouTube" />
        <Chip big={`${card.voice_notes_millions.toFixed(1)}M`} small="voice notes" />
      </div>
    </div>
  )
  return (
    <StandardCard
      copy={copy}
      visual={visual}
      showExtra={false}
      hero={
        <HeroNumber len={String(p.value).length + 3}>
          <CountUp parts={p} />
        </HeroNumber>
      }
    />
  )
}
