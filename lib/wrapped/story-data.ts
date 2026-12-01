import type {
  DataCard, HotspotCard, IspsCard, PaymentsCard, PeopleCard, PlatformWrappedPayload, StoryData, SummaryCard,
  SummaryHighlight, WrappedCardData, WrappedPayload,
} from "./types"

export function toStoryData(p: WrappedPayload): StoryData {
  return {
    year: p.year,
    mode: "owner",
    edition: p.edition,
    currency: p.currency || "KES",
    isp: p.isp,
    archetype: p.archetype,
    cards: Array.isArray(p.cards) ? p.cards : [],
    generatedAt: p.generated_at,
  }
}

/** Platform payloads have no summary card, so build one from the cards present (never revenue). */
function platformSummary(cards: WrappedCardData[]): SummaryCard {
  const find = <T extends WrappedCardData>(id: string) => cards.find((c) => c.id === id) as T | undefined
  const highlights: SummaryHighlight[] = []
  const isps = find<IspsCard>("isps")
  const people = find<PeopleCard>("people")
  const data = find<DataCard>("data")
  const pay = find<PaymentsCard>("payments")
  const hot = find<HotspotCard>("hotspot")
  if (isps) highlights.push({ key: "isps", label: "ISPs on Netily", value: isps.total })
  if (people) highlights.push({ key: "customers", label: "People connected", value: people.total_customers })
  if (data) highlights.push({ key: "data", label: "Data delivered", value: data.bytes, unit: "bytes" })
  if (pay) highlights.push({ key: "payments", label: "Payments processed", value: pay.count })
  if (hot && highlights.length < 4) highlights.push({ key: "hotspot", label: "Hotspot sessions", value: hot.sessions })
  return { id: "summary", highlights: highlights.slice(0, 4) }
}

export function toPlatformStoryData(p: PlatformWrappedPayload): StoryData {
  const base = Array.isArray(p.cards) ? p.cards : []
  const cards = base.some((c) => c.id === "summary") ? base : [...base, platformSummary(base)]
  return {
    year: p.year,
    mode: "platform",
    edition: "full",
    currency: p.currency || "KES",
    isp: { name: "Netily", logo_url: null, brand_color: null, joined_on: `${p.year}-01-01`, days_with_netily: 0, first_year: false },
    archetype: null,
    cards,
    generatedAt: p.generated_at,
  }
}
