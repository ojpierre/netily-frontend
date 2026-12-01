"use client"

import React from "react"
import type { CardContext, StoryData, WrappedCardData } from "@/lib/wrapped/types"
import { paletteForCard } from "@/lib/wrapped/copy"
import { Blobs, CardStateProvider, Grain, WRAPPED_CSS } from "./kit"
import { IntroCardView } from "./intro"
import { TenureCardView } from "./tenure"
import { CustomersCardView, PeopleCardView } from "./customers"
import { DataCardView } from "./data"
import { HoursCardView } from "./hours"
import { PeakCardView } from "./peak"
import { HotspotCardView } from "./hotspot"
import { PaymentsCardView } from "./payments"
import { LoyaltyCardView } from "./loyalty"
import { RouterCardView } from "./router"
import { SupportCardView } from "./support"
import { ArchetypeCardView } from "./archetype"
import { ThanksCardView } from "./thanks"
import { SummaryCardView } from "./summary"
import { FastestGrowingCardView, IspsCardView, TownsCardView } from "./platform"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Renderer = React.ComponentType<{ card: any; ctx: CardContext }>

const REGISTRY: Record<string, Renderer> = {
  intro: IntroCardView,
  tenure: TenureCardView,
  customers: CustomersCardView,
  data: DataCardView,
  hours: HoursCardView,
  peak: PeakCardView,
  hotspot: HotspotCardView,
  payments: PaymentsCardView,
  loyalty: LoyaltyCardView,
  router: RouterCardView,
  support: SupportCardView,
  archetype: ArchetypeCardView,
  thanks: ThanksCardView,
  summary: SummaryCardView,
  isps: IspsCardView,
  people: PeopleCardView,
  towns: TownsCardView,
  fastest_growing: FastestGrowingCardView,
}

const OWNER_ONLY = new Set(["tenure", "customers", "hours", "loyalty", "router", "archetype"])
const PLATFORM_ONLY = new Set(["isps", "people", "towns", "fastest_growing"])

/** Drops unknown ids and cards that can't render in this mode. */
export function renderableCards(story: Pick<StoryData, "cards" | "mode" | "archetype">): WrappedCardData[] {
  return story.cards.filter((c) => {
    if (!REGISTRY[c.id]) return false
    if (story.mode === "owner" && PLATFORM_ONLY.has(c.id)) return false
    if (story.mode === "platform" && OWNER_ONLY.has(c.id)) return false
    if (c.id === "archetype" && !story.archetype) return false
    return true
  })
}

export function WrappedCardView({ card, ctx }: { card: WrappedCardData; ctx: CardContext }) {
  const Renderer = REGISTRY[card.id]
  if (!Renderer) return null
  const palette = paletteForCard(card, ctx)
  return (
    <CardStateProvider value={{ ctx, palette }}>
      <div
        className={`absolute inset-0 overflow-hidden text-white ${ctx.reduced ? "w-static" : ""}`}
        style={{
          containerType: "inline-size",
          background: `linear-gradient(160deg, ${palette.a} 0%, ${palette.b} 100%)`,
        }}
        data-wrapped-card={card.id}
      >
        <style>{WRAPPED_CSS}</style>
        <Blobs palette={palette} />
        <Renderer card={card} ctx={ctx} />
        <Grain />
      </div>
    </CardStateProvider>
  )
}

export function backgroundFor(card: WrappedCardData, ctx: CardContext): string {
  const p = paletteForCard(card, ctx)
  return `linear-gradient(160deg, ${p.a} 0%, ${p.b} 100%)`
}
