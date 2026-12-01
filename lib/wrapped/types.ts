// Types for Netily Wrapped. Shapes follow the backend contract (apps/analytics wrapped).

export type WrappedEdition = "full" | "welcome"

export interface WrappedStatus {
  year: number
  enabled: boolean
  can_view: boolean
  opened: boolean
  completed: boolean
}

export interface WrappedPeriod {
  start: string
  end: string
  partial: boolean
}

export interface WrappedIsp {
  name: string
  logo_url: string | null
  brand_color: string | null
  joined_on: string
  days_with_netily: number
  first_year: boolean
}

export type ArchetypeId =
  | "night_owl"
  | "hotspot_hustler"
  | "fibre_builder"
  | "community_pillar"
  | "rocket"
  | "steady_hand"

export interface WrappedArchetype {
  id: ArchetypeId | string
  title: string
  line: string
}

export interface IntroCard { id: "intro" }
export interface TenureCard { id: "tenure"; days: number; joined_on: string; first_year: boolean }
export interface CustomersCard {
  id: "customers"
  new_customers: number
  total_active: number
  growth: number | null
  peak_month: string | null
  peak_month_count: number | null
  matatus: number | null
}
export interface DataCard {
  id: "data"
  bytes: number
  matches: number
  youtube_hours: number
  voice_notes_millions: number
}
export interface HoursCard { id: "hours"; hours: number; years: number }
export interface PeakCard {
  id: "peak"
  at: string
  concurrent: number
  isp_name?: string | null // platform only
}
export interface HotspotCard {
  id: "hotspot"
  sessions: number
  unique_people: number
  top_plan?: { name: string; price: number; count: number } | null
}
export interface PaymentsCard {
  id: "payments"
  count: number
  every_minutes?: number
  revenue?: number | null
}
export interface LoyaltyCard {
  id: "loyalty"
  repeat_rate: number | null
  oldest_customer_year: number | null
}
export interface RouterCard { id: "router"; name: string; share_pct: number }
export interface SupportCard {
  id: "support"
  resolved: number
  median_first_response_minutes?: number | null
}
export interface ArchetypeCard { id: "archetype" }
export interface ThanksCard { id: "thanks" }
export interface SummaryHighlight {
  key: string
  label: string
  value: number
  unit?: string
}
export interface SummaryCard { id: "summary"; highlights: SummaryHighlight[] }

// Platform-only
export interface IspsCard { id: "isps"; total: number; new_this_year: number }
export interface PeopleCard { id: "people"; total_customers: number; new_customers: number }
export interface TownsCard { id: "towns"; towns: { name: string; isps: number }[] }
export interface FastestGrowingCard {
  id: "fastest_growing"
  isps: { name: string; new_customers: number; growth: number | null }[]
}

export interface UnknownCard { id: string; [key: string]: unknown }

export type KnownCard =
  | IntroCard | TenureCard | CustomersCard | DataCard | HoursCard | PeakCard
  | HotspotCard | PaymentsCard | LoyaltyCard | RouterCard | SupportCard
  | ArchetypeCard | ThanksCard | SummaryCard
  | IspsCard | PeopleCard | TownsCard | FastestGrowingCard

export type WrappedCardData = KnownCard | UnknownCard

export const KNOWN_CARD_IDS: readonly string[] = [
  "intro", "tenure", "customers", "data", "hours", "peak", "hotspot", "payments",
  "loyalty", "router", "support", "archetype", "thanks", "summary",
  "isps", "people", "towns", "fastest_growing",
]

export interface WrappedPayload {
  year: number
  edition: WrappedEdition
  generated_at: string
  period: WrappedPeriod
  currency: string
  isp: WrappedIsp
  archetype: WrappedArchetype | null
  cards: WrappedCardData[]
}

export interface PlatformWrappedPayload {
  year: number
  generated_at: string
  period: WrappedPeriod
  currency: string
  cards: WrappedCardData[]
}

export type WrappedEvent = "viewed" | "completed" | "shared"

export interface WrappedSettings {
  wrapped_enabled: boolean
  year: number
  window: { start: string; end: string }
}

/** Normalised input the story player works from (owner, tenant view-as, or platform). */
export interface StoryData {
  year: number
  mode: "owner" | "platform"
  edition: WrappedEdition
  currency: string
  isp: WrappedIsp
  archetype: WrappedArchetype | null
  cards: WrappedCardData[]
  generatedAt?: string
}

/** Context handed to every card component. */
export interface CardContext {
  year: number
  mode: "owner" | "platform"
  edition: WrappedEdition
  currency: string
  isp: WrappedIsp
  archetype: WrappedArchetype | null
  /** Platform public/marketing mode: hides revenue and ISP names. */
  publicMode: boolean
  /** Reduced motion or static (gallery): no count-ups, no loops, final states. */
  reduced: boolean
  /** Position in the story (used to rotate palettes). */
  index: number
  total: number
  cards: WrappedCardData[]
  /** Called after the owner shares/downloads their card (summary card). */
  onShared?: () => void
}
