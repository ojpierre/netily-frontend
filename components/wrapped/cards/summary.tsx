"use client"

import React, { useState } from "react"
import { motion } from "framer-motion"
import { Download, Share2 } from "lucide-react"
import type { CardContext, PaymentsCard, SummaryCard } from "@/lib/wrapped/types"
import { buildHighlights, formatHighlight } from "@/lib/wrapped/copy"
import { InternetilyLogo } from "@/components/internetily-logo"
import { downloadBlob, FOOTER_SITE, FOOTER_TEXT, posterFilename, renderPoster, sharePoster, type ShareFormat } from "@/lib/wrapped/share-image"
import { BODY_FONT, DISPLAY_FONT, Kicker, useCard } from "./kit"
import { Emblem } from "./archetype"
import { IspMark } from "./intro"

export function SummaryCardView({ ctx }: { card: SummaryCard; ctx: CardContext }) {
  const { palette } = useCard()
  const [includeRevenue, setIncludeRevenue] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const platform = ctx.mode === "platform"
  const hasRevenue = !platform && !!(ctx.cards.find((c) => c.id === "payments") as PaymentsCard | undefined)?.revenue
  const highlights = buildHighlights({ cards: ctx.cards, currency: ctx.currency }, includeRevenue && hasRevenue)
  const tagline = platform ? "Together, we connected Kenya." : "Thank you for building with us."

  const poster = (format: ShareFormat) =>
    renderPoster({
      format, year: ctx.year, name: ctx.isp.name, logoUrl: ctx.isp.logo_url, archetype: ctx.archetype, palette,
      highlights: highlights.map((h) => ({ label: h.label, value: formatHighlight(h, ctx.currency) })),
      tagline,
    })

  async function run(kind: string, fn: () => Promise<string>) {
    if (busy) return
    setBusy(kind)
    setMessage("")
    try {
      setMessage(await fn())
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong. Please try again.")
    } finally {
      setBusy(null)
    }
  }

  const download = (format: ShareFormat) =>
    run(format, async () => {
      const blob = await poster(format)
      downloadBlob(blob, posterFilename(ctx.isp.name, ctx.year, format))
      ctx.onShared?.()
      return `Saved your ${format === "story" ? "Story" : "Feed"} image.`
    })

  const share = () =>
    run("share", async () => {
      const blob = await poster("story")
      const result = await sharePoster(blob, posterFilename(ctx.isp.name, ctx.year, "story"), platform ? `Netily Wrapped ${ctx.year}` : `${ctx.isp.name} on Netily Wrapped ${ctx.year}`)
      if (result === "cancelled") return ""
      ctx.onShared?.()
      return result === "shared" ? "Shared." : "Saved your image to share."
    })

  const btn = "flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 19.5cqw)", paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 6cqw)", paddingInline: "6cqw" }}
    >
      <Kicker>{platform ? `Netily Wrapped ${ctx.year}` : `Your Netily Wrapped ${ctx.year}`}</Kicker>

      {/* Poster */}
      <motion.div
        initial={ctx.reduced ? false : { opacity: 0, y: 24, rotate: -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.1 }}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{
          marginBlock: "3cqw", borderRadius: "5cqw", padding: "5cqw", display: "flex", flexDirection: "column", gap: "3cqw",
          background: `linear-gradient(165deg, ${palette.a}, ${palette.b})`, border: "1px solid rgba(255,255,255,0.35)", boxShadow: "0 4cqw 12cqw rgba(0,0,0,0.4)",
        }}
        aria-label="Your summary poster"
      >
        <div className="flex items-center" style={{ gap: "3.4cqw" }}>
          <IspMark ctx={ctx} size="14cqw" />
          <div className="min-w-0">
            <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: "5.6cqw", lineHeight: 1.05, color: "#fff", letterSpacing: "-0.02em" }} className="truncate">{ctx.isp.name}</div>
            <div style={{ fontFamily: BODY_FONT, fontWeight: 600, fontSize: "3.6cqw", color: "rgba(255,255,255,0.92)" }}>Netily Wrapped {ctx.year}</div>
          </div>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2" style={{ gap: "2.6cqw" }}>
          {highlights.map((h, i) => {
            const value = formatHighlight(h, ctx.currency)
            return (
              <motion.div
                key={h.key}
                initial={ctx.reduced ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.1 }}
                className="flex min-h-0 flex-col justify-center"
                style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.22)", borderRadius: "3.6cqw", padding: "2.4cqw 3cqw", overflow: "hidden" }}
              >
                <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: `${value.length > 7 ? 6.2 : value.length > 5 ? 7.4 : 9}cqw`, color: palette.accent, letterSpacing: "-0.03em", lineHeight: 1, whiteSpace: "nowrap" }}>{value}</div>
                <div style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: "3.3cqw", color: "#fff", marginTop: "1cqw", lineHeight: 1.12 }}>{h.label}</div>
              </motion.div>
            )
          })}
        </div>
        <div className="flex items-center" style={{ gap: "3cqw" }}>
          {ctx.archetype ? (
            <>
              <div style={{ width: "13cqw", flexShrink: 0 }}><Emblem id={ctx.archetype.id} palette={palette} /></div>
              <div className="min-w-0">
                <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: "4.8cqw", color: "#fff", lineHeight: 1.1 }}>{ctx.archetype.title}</div>
                <div style={{ fontFamily: BODY_FONT, fontSize: "3.2cqw", color: "rgba(255,255,255,0.92)", lineHeight: 1.25 }}>{ctx.archetype.line}</div>
              </div>
            </>
          ) : (
            <div style={{ fontFamily: BODY_FONT, fontWeight: 700, fontSize: "4.2cqw", color: "#fff" }}>{tagline}</div>
          )}
        </div>
        {/* Mirrors the exported poster footer: Internetily lockup + site */}
        <div className="flex items-center justify-center" style={{ gap: "2.6cqw", fontFamily: BODY_FONT, fontSize: "3.2cqw", fontWeight: 600, color: "rgba(255,255,255,0.9)" }} aria-label={FOOTER_TEXT}>
          <InternetilyLogo tone="onDark" className="h-[max(24px,6cqw)]" />
          <span aria-hidden className="h-[1.2em] w-px bg-white/50" />
          <span aria-hidden>{FOOTER_SITE}</span>
        </div>
      </motion.div>

      {/* Controls */}
      <div className="flex flex-col gap-2" style={{ fontFamily: BODY_FONT }}>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!!busy} onClick={() => download("story")} className={`${btn} bg-white text-slate-900`}>
            <Download className="h-4 w-4" aria-hidden />{busy === "story" ? "Preparing…" : "Story"}
            <span className="sr-only"> image, 1080 by 1920</span>
          </button>
          <button type="button" disabled={!!busy} onClick={() => download("feed")} className={`${btn} bg-white text-slate-900`}>
            <Download className="h-4 w-4" aria-hidden />{busy === "feed" ? "Preparing…" : "Feed"}
            <span className="sr-only"> image, 1080 by 1350</span>
          </button>
        </div>
        <button type="button" disabled={!!busy} onClick={share} className={`${btn} text-slate-900`} style={{ background: palette.accent }}>
          <Share2 className="h-4 w-4" aria-hidden />{busy === "share" ? "Preparing…" : "Share"}
        </button>
        {hasRevenue && (
          <button
            type="button" role="switch" aria-checked={includeRevenue} onClick={() => setIncludeRevenue((v) => !v)}
            className="flex min-h-[40px] items-center justify-between gap-3 rounded-full px-4 text-left text-xs font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            style={{ background: "rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.25)" }}
          >
            <span>Include revenue on my card</span>
            <span className="relative inline-block h-5 w-9 shrink-0 rounded-full" style={{ background: includeRevenue ? "#4ade80" : "rgba(255,255,255,0.35)" }}>
              <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all" style={{ left: includeRevenue ? "1.1rem" : "0.125rem" }} />
            </span>
          </button>
        )}
        <p role="status" aria-live="polite" className="min-h-[1rem] text-center text-xs font-semibold text-white">{message}</p>
      </div>
    </div>
  )
}
