"use client"

import React from "react"
import { motion } from "framer-motion"
import type { CardContext, ThanksCard } from "@/lib/wrapped/types"
import { getCopy } from "@/lib/wrapped/copy"
import { BODY_FONT, DISPLAY_FONT, ExtraLine, Kicker, Words, useCard } from "./kit"
import { InternetilyLogo } from "@/components/internetily-logo"

// A loose, quick scrawl in the spirit of a doctor's signature. Drawn as two strokes.
const SCRAWL =
  "M10 72 C16 34 34 22 40 48 C44 66 26 84 24 66 C22 46 58 30 76 56 C86 70 68 82 76 62 C88 36 108 44 102 68 C98 82 122 56 134 46 C146 36 140 72 156 62 C172 52 168 28 188 40 C204 50 184 78 198 70 C214 62 232 36 246 52 C254 62 242 80 260 68 C272 62 282 56 292 50"
const FLOURISH = "M18 94 C80 84 180 102 288 80"

export function ThanksCardView({ card, ctx }: { card: ThanksCard; ctx: CardContext }) {
  const { palette } = useCard()
  const copy = getCopy(card, ctx)!
  const draw = (delay: number, duration: number) =>
    ctx.reduced
      ? { initial: false as const, animate: { pathLength: 1 } }
      : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { delay, duration, ease: [0.4, 0, 0.2, 1] as [number, number, number, number] } }
  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 19.5cqw)", paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 9cqw)", paddingInline: "7cqw" }}
    >
      <Kicker>{copy.kicker}</Kicker>
      <motion.h2
        initial={ctx.reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6 }}
        style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: "18cqw", letterSpacing: "-0.03em", lineHeight: 0.95, color: palette.accent, marginTop: "4cqw" }}
      >
        {copy.hero}
      </motion.h2>
      <Words
        text={copy.line}
        delay={0.5}
        style={{ fontFamily: BODY_FONT, fontSize: "5.2cqw", lineHeight: 1.36, fontWeight: 500, color: "#fff", marginTop: "5cqw", maxWidth: "34ch" }}
      />
      <div className="relative flex min-h-0 flex-1 flex-col justify-end">
        <svg viewBox="0 0 300 110" style={{ width: "78cqw", marginBottom: "-1cqw" }} fill="none" role="img" aria-label="Handwritten signature">
          <motion.path d={SCRAWL} stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" {...draw(1.6, 1.2)} />
          <motion.path d={FLOURISH} stroke={palette.accent} strokeWidth={2.6} strokeLinecap="round" {...draw(2.7, 0.5)} />
        </svg>
        <motion.div
          initial={ctx.reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.1, duration: 0.6 }}
          className="flex flex-col items-start"
          style={{ gap: "2cqw", marginTop: "1cqw" }}
        >
          <span style={{ fontFamily: BODY_FONT, fontWeight: 600, fontSize: "3.8cqw", color: "#fff", letterSpacing: "0.02em" }}>With thanks, the team at</span>
          {/* Official white lockup; max() keeps it at the 24px brand minimum on small screens */}
          <InternetilyLogo tone="onDark" className="h-[max(24px,7.5cqw)]" />
        </motion.div>
        {copy.extra && <ExtraLine text={copy.extra} delay={3.4} />}
      </div>
    </div>
  )
}
