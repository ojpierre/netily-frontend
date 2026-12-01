// Copy for every Netily Wrapped card (plain text). Cards render this copy and the
// player uses the same strings for the aria-live text equivalent.
import type {
  ArchetypeCard, CardContext, CustomersCard, DataCard, FastestGrowingCard, HotspotCard, HoursCard, IspsCard,
  LoyaltyCard, PaymentsCard, PeakCard, PeopleCard, RouterCard, StoryData, SummaryHighlight, SupportCard,
  TenureCard, TownsCard, WrappedCardData,
} from "./types"
import {
  formatBytes, formatCompact, formatInt, formatMoment, formatMoney, monthName, monthYear, plural,
} from "./format"
import {
  archetypePalette, brandPalette, PLATFORM_PALETTE, rotatingPalette, type Palette,
} from "./palettes"

export interface CardCopy {
  kicker: string
  hero: string
  line: string
  extra?: string
}

export function paletteForCard(card: WrappedCardData, ctx: CardContext): Palette {
  if (ctx.mode === "platform") {
    return card.id === "intro" || card.id === "thanks" ? PLATFORM_PALETTE : rotatingPalette(ctx.index + 1)
  }
  if (card.id === "intro") return brandPalette(ctx.isp.brand_color) ?? rotatingPalette(0)
  if (card.id === "archetype" || card.id === "summary") {
    return archetypePalette(ctx.archetype) ?? brandPalette(ctx.isp.brand_color) ?? rotatingPalette(ctx.index)
  }
  return rotatingPalette(ctx.index)
}

function dataLine(c: DataCard): string {
  if (c.matches >= 50) return `Enough to stream ~${formatInt(c.matches)} football matches in HD.`
  if (c.youtube_hours >= 50) return `That's about ${formatInt(c.youtube_hours)} hours of YouTube.`
  if (c.voice_notes_millions >= 1) return `That's about ${c.voice_notes_millions.toFixed(1)} million WhatsApp voice notes.`
  return `That's about ${formatInt(c.voice_notes_millions * 1e6)} WhatsApp voice notes.`
}

function responseLine(minutes: number | null | undefined): string {
  if (minutes == null) return "Every one of them left a customer better off."
  if (minutes <= 60) return "And you answered most of them in under an hour."
  if (minutes <= 120) return "And you answered most of them in under 2 hours."
  if (minutes <= 240) return "And you answered most of them in under 4 hours."
  return "And you answered most of them within a day."
}

function everyLine(mins: number): string {
  if (mins <= 1) return "about every minute"
  if (mins < 120) return `about every ${mins} minutes`
  if (mins < 2880) return `about every ${Math.round(mins / 60)} hours`
  return `about every ${Math.round(mins / 1440)} days`
}

export function paymentRevenueLine(c: PaymentsCard, ctx: CardContext): string | null {
  if (ctx.publicMode || c.revenue == null || c.revenue <= 0) return null
  return ctx.mode === "platform"
    ? `${formatMoney(c.revenue, ctx.currency)} in total value (internal).`
    : `That's ${formatMoney(c.revenue, ctx.currency)} collected through Netily.`
}

export function getCopy(card: WrappedCardData, ctx: CardContext): CardCopy | null {
  const platform = ctx.mode === "platform"
  const name = ctx.isp.name
  switch (card.id) {
    case "intro":
      return {
        kicker: `Netily Wrapped ${ctx.year}`,
        hero: String(ctx.year),
        line: platform
          ? "Netily, what a year. Let's look back at everything we built together."
          : ctx.edition === "welcome"
            ? `Welcome, ${name}. Your first Netily chapter starts here.`
            : `${name}, what a year. Let's look back at everything you built.`,
      }
    case "tenure": {
      const c = card as TenureCard
      const joined = monthYear(c.joined_on)
      return {
        kicker: "Your time with Netily",
        hero: `${formatInt(c.days)} ${plural(c.days, "day")}`,
        line: c.first_year
          ? `You joined us in ${monthName(c.joined_on)}. Welcome to your first Netily year.`
          : `You've been running on Netily since ${joined}.`,
      }
    }
    case "customers": {
      const c = card as CustomersCard
      const n = c.new_customers
      const parts: string[] = []
      parts.push(n === 1 ? "Your first customer is online. Every network starts here." : `That's ${formatInt(n)} homes and businesses that got online because of you.`)
      if (c.peak_month && n >= 3) parts.push(`${monthName(c.peak_month)} was your biggest month.`)
      const extra = c.growth && c.growth >= 1.1
        ? `You grew your network by ${c.growth.toFixed(1)}×.`
        : c.matatus
          ? `Enough people to fill ${formatInt(c.matatus)} ${plural(c.matatus, "matatu")}.`
          : undefined
      return { kicker: "Customers you connected", hero: `+${formatInt(n)}`, line: parts.join(" "), extra }
    }
    case "data": {
      const c = card as DataCard
      return {
        kicker: platform ? "Data delivered on Netily" : "Data you delivered",
        hero: formatBytes(c.bytes),
        line: dataLine(c),
        extra: `${formatInt(c.youtube_hours)} hours of YouTube · ${c.voice_notes_millions.toFixed(1)}M voice notes`,
      }
    }
    case "hours": {
      const c = card as HoursCard
      const years = c.years >= 10 ? Math.round(c.years) : Number(c.years.toFixed(1))
      return {
        kicker: "Hours online",
        hero: `${formatCompact(c.hours)} hours`,
        line: c.years >= 1
          ? `Your customers spent ${years} ${plural(years, "year")} online, combined, this year.`
          : `Your customers spent ${formatInt(c.hours / 24)} days online, combined, this year.`,
      }
    }
    case "peak": {
      const c = card as PeakCard
      if (platform) {
        return {
          kicker: "The busiest moment on Netily",
          hero: formatMoment(c.at),
          line: `${formatInt(c.concurrent)} people were online at the same time on a single network${!ctx.publicMode && c.isp_name ? `, ${c.isp_name}` : ""}.`,
        }
      }
      return {
        kicker: "Your busiest moment",
        hero: formatMoment(c.at),
        line: `At your peak, ${formatInt(c.concurrent)} people were online at the same time. Your network carried the whole neighbourhood.`,
      }
    }
    case "hotspot": {
      const c = card as HotspotCard
      const plan = c.top_plan
      return {
        kicker: platform ? "Hotspot nation" : "Hotspot hero",
        hero: `${formatInt(c.sessions)} hotspot ${plural(c.sessions, "session")}`,
        line: platform
          ? `${formatInt(c.unique_people)} different people connected to a Netily hotspot.`
          : plan
            ? `Your favourite plan was ${plan.name} · ${ctx.currency} ${formatInt(plan.price)}, bought ${formatInt(plan.count)} times. ${formatInt(c.unique_people)} different people connected to your Wi-Fi.`
            : `${formatInt(c.unique_people)} different people connected to your Wi-Fi.`,
      }
    }
    case "payments": {
      const c = card as PaymentsCard
      const rev = paymentRevenueLine(c, ctx)
      return {
        kicker: platform ? "Payments processed" : "Payments that came in",
        hero: `${formatInt(c.count)} ${plural(c.count, "payment")}`,
        line: platform
          ? "Every one of them kept someone connected."
          : c.every_minutes
            ? `Customers paid you ${everyLine(c.every_minutes)}, all year long.`
            : "Customers kept paying you, all year long.",
        extra: rev ?? undefined,
      }
    }
    case "loyalty": {
      const c = card as LoyaltyCard
      if (c.repeat_rate != null) {
        return {
          kicker: "Your most loyal customers",
          hero: `${c.repeat_rate}%`,
          line: `${c.repeat_rate}% of your hotspot users came back again and again. People choose you.`,
          extra: c.oldest_customer_year ? `Your longest-standing customer has been with you since ${c.oldest_customer_year}.` : undefined,
        }
      }
      return {
        kicker: "Your most loyal customers",
        hero: `Since ${c.oldest_customer_year}`,
        line: `Your longest-standing customer has been with you since ${c.oldest_customer_year}.`,
      }
    }
    case "router": {
      const c = card as RouterCard
      return {
        kicker: "Your hardest-working router",
        hero: c.name,
        line: `This one carried ${c.share_pct}% of your traffic. Give it a pat.`,
      }
    }
    case "support": {
      const c = card as SupportCard
      return {
        kicker: platform ? "Support, by the Netily team" : "Support you gave",
        hero: `${formatInt(c.resolved)} ${plural(c.resolved, "ticket")} resolved`,
        line: platform ? "Every ticket was a customer helped. Thank you, team." : responseLine(c.median_first_response_minutes),
      }
    }
    case "archetype": {
      void (card as ArchetypeCard)
      if (!ctx.archetype) return null
      return { kicker: "Your ISP personality", hero: ctx.archetype.title, line: ctx.archetype.line }
    }
    case "thanks":
      return {
        kicker: "Thank you",
        hero: platform ? "Thank you, team." : "Thank you.",
        line: platform
          ? `From all of us: thank you for building Netily in ${ctx.year}. Every ISP we supported made Kenya a little more connected. Here's to ${ctx.year + 1}.`
          : `From all of us at Netily: thank you for building with us in ${ctx.year}. Every customer you connected made Kenya a little more connected. Here's to ${ctx.year + 1}.`,
        extra: platform ? undefined : `We're already building what's next for ${ctx.year + 1}.`,
      }
    case "summary":
      return {
        kicker: "Your year, in four numbers",
        hero: platform ? `Netily ${ctx.year}` : `${ctx.isp.name}, ${ctx.year}`,
        line: "Share your card.",
      }
    case "isps": {
      const c = card as IspsCard
      return {
        kicker: "ISPs on Netily",
        hero: `${formatInt(c.total)} ISPs`,
        line: `${formatInt(c.new_this_year)} new ${plural(c.new_this_year, "ISP")} chose Netily in ${ctx.year}.`,
      }
    }
    case "people": {
      const c = card as PeopleCard
      return {
        kicker: "People connected",
        hero: formatCompact(c.total_customers),
        line: `people connected across Kenya, ${formatInt(c.new_customers)} of them new this year.`,
      }
    }
    case "towns": {
      const c = card as TownsCard
      const first = c.towns[0]?.name
      const second = c.towns[1]?.name
      return {
        kicker: "Where Netily lives",
        hero: `${c.towns.length} ${plural(c.towns.length, "town")}`,
        line: first && second ? `From ${first} to ${second} and beyond, Netily keeps towns online.` : "Netily keeps towns online.",
      }
    }
    case "fastest_growing": {
      const c = card as FastestGrowingCard
      const top = c.isps[0]
      return {
        kicker: "Fastest growing",
        hero: ctx.publicMode ? "Five ISPs on the rise" : (top?.name ?? "Fastest growing"),
        line: ctx.publicMode
          ? `The five fastest-growing ISPs on Netily added ${formatInt(c.isps.reduce((s, i) => s + i.new_customers, 0))} customers between them.`
          : `${top ? `${formatInt(top.new_customers)} new customers` : ""} led the pack.`,
      }
    }
    default:
      return null
  }
}

/** Plain-text equivalent for aria-live: "Card 3 of 13: ...". */
export function cardAriaText(card: WrappedCardData, ctx: CardContext): string {
  const c = getCopy(card, ctx)
  if (!c) return ""
  const bits = [c.kicker, c.hero, c.line, c.extra].filter(Boolean)
  return `Card ${ctx.index + 1} of ${ctx.total}: ${bits.join(". ").replace(/\.\.+/g, ".")}`
}

/** Top-4 highlights for the summary card/poster, optionally swapping payments for revenue. */
export function buildHighlights(story: Pick<StoryData, "cards" | "currency">, includeRevenue: boolean): SummaryHighlight[] {
  const summary = story.cards.find((c) => c.id === "summary") as { highlights?: SummaryHighlight[] } | undefined
  const base = (summary?.highlights ?? []).slice(0, 4)
  if (!includeRevenue) return base
  const pay = story.cards.find((c) => c.id === "payments") as PaymentsCard | undefined
  if (!pay?.revenue) return base
  const rev: SummaryHighlight = { key: "revenue", label: "Collected via Netily", value: pay.revenue, unit: "money" }
  const i = base.findIndex((h) => h.key === "payments")
  if (i >= 0) { const next = [...base]; next[i] = rev; return next }
  return [...base.slice(0, 3), rev]
}

export function formatHighlight(h: SummaryHighlight, currency: string): string {
  if (h.unit === "bytes") return formatBytes(h.value)
  if (h.unit === "money") return formatMoney(h.value, currency)
  return h.value >= 1e6 ? formatCompact(h.value) : formatInt(h.value)
}
