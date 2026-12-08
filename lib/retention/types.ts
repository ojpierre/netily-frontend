// Shared types for the Retention Studio (tenant + platform audiences).
// Everything here is plain data so a real API can return the same shapes.

export type Audience = "tenant" | "platform"
export type Tone = "emerald" | "amber" | "rose" | "sky" | "violet" | "slate"
export type Channel = "sms" | "email"
export type ChaseStatus = "todo" | "contacted" | "promised" | "won" | "lost"
export type PeriodDays = 30 | 90

export type IconKey =
  | "expired" | "clock" | "alert" | "trophy" | "gem" | "sparkles" | "heart"
  | "gift" | "message" | "mail" | "zap" | "repeat" | "phone" | "users" | "ghost"
  | "calendar" | "trending"

export interface PaymentRecord {
  daysAgo: number
  amount: number
  method: string
  status: "paid" | "late" | "failed"
}

export interface ScoreFactor {
  label: string
  /** positive = lowers churn / raises loyalty, negative = the opposite */
  delta: number
}

export interface Member {
  id: string
  name: string
  /** Platform audience: the ISP owner. Tenant: undefined */
  contact?: string
  phone: string
  email?: string
  town: string
  planName: string
  planCycle: string
  planPrice: number
  /** What this customer is worth per month */
  monthlyValue: number
  lifetimeValue: number
  /** Billing / connection kind: "PPPoE" | "Hotspot" or "Monthly" | "Annual" | "Trial" */
  kind: string
  /** Days from today until expiry. Negative = days lapsed. */
  expiryDays: number
  lastPaymentDaysAgo: number | null
  lastPaymentAmount: number
  tenureMonths: number
  /** Completed paid subscription renewals since activation (tenant audience). */
  renewalsCount?: number
  /** Usage GB/mo (tenant) or customer count (platform) */
  stat: number
  statTrendPct: number
  churnRisk: number
  loyalty: number
  tags: string[]
  segments: string[]
  payments: PaymentRecord[]
  factors: ScoreFactor[]
}

export interface SegmentBucket {
  id: string
  label: string
  test: (m: Member) => boolean
}

export type SortKey = "value" | "ltv" | "expiry" | "score" | "name" | "usage" | "renewals"

export interface SegmentDef {
  id: string
  label: string
  icon: IconKey
  tone: Tone
  why: string
  play: string
  playCta: string
  valueBasis: "monthly" | "lifetime"
  scoreKind: "risk" | "loyalty"
  valueNote: string
  defaultSort: SortKey
  buckets?: SegmentBucket[]
  /** Suggested template id to pre-select for "Run this play" */
  templateId: string
}

export interface GiftOption {
  id: string
  label: string
  description: string
  icon: IconKey
  unit: string
  unitLabel: string
  presets: number[]
  defaultAmount: number
  max: number
  /** How the revenue cost is computed */
  cost: { type: "perDayOfPlan" | "percentOfPlan" | "flat" | "perUnit"; rate?: number }
  /** Text used inside the SMS, e.g. "5 free days of internet" */
  phrase: (amount: number) => string
}

export interface MessageTemplate {
  id: string
  label: string
  subject?: string
  body: string
}

export interface Staff {
  id: string
  name: string
}

export interface ChaseGoal {
  id: string
  label: string
}

export interface MergeField {
  token: string
  label: string
}

export interface RetentionConfig {
  audience: Audience
  title: string
  subtitle: string
  entityPlural: string
  entitySingular: string
  statLabel: string
  statUnit: string
  valueLabel: string
  monthlyLabel: string
  kindLabel: string
  planLabel: string
  locationLabel: string
  scoreNames: { risk: string; loyalty: string }
  kpiLabels: { retention: string; atRisk: string; expired: string; winbacks: string; chase: string }
  channels: Channel[]
  smsCostKes: number
  paybill: string
  segments: SegmentDef[]
  gifts: GiftOption[]
  templates: MessageTemplate[]
  staff: Staff[]
  goals: ChaseGoal[]
  mergeFields: MergeField[]
  quickLogs: string[]
  chaseTitle: string
  playbookIntro: string
  campaignIntro: string
}

export interface ChaseLogEntry {
  at: number
  text: string
  by: string
}

export interface ChaseItem {
  id: string
  memberId: string
  status: ChaseStatus
  goal: string
  ownerId: string
  /** YYYY-MM-DD */
  due: string
  note: string
  value: number
  lastTouchAt: number | null
  log: ChaseLogEntry[]
}

export interface ActivityEntry {
  id: string
  memberId: string
  kind: "gift" | "sms" | "email" | "chase" | "note" | "campaign"
  text: string
  at: number
  by: string
}

export interface Campaign {
  id: string
  name: string
  segmentId: string
  channel: "sms" | "email" | "sms+email"
  offer: string
  status: "running" | "completed" | "scheduled"
  sent: number
  responded: number
  renewed: number
  recovered: number
  cost: number
  startedDaysAgo: number
}

export interface Playbook {
  id: string
  name: string
  description: string
  icon: IconKey
  enabled: boolean
  lastRun: string
  stat: string
}

export interface PeriodStats {
  retentionRate: number
  retentionDelta: number
  atRisk?: number
  atRiskDelta?: number
  atRiskValue?: number
  expired?: number
  expiredDelta?: number
  expiredValue?: number
  winbacks: number
  winbacksDelta?: number
  recovered: number
  sparkRetention: number[]
  sparkAtRisk: number[]
  sparkExpired: number[]
  sparkWinbacks: number[]
  sparkChase: number[]
}

export interface RetentionDataset {
  config: RetentionConfig
  members: Member[]
  chase: ChaseItem[]
  campaigns: Campaign[]
  playbooks: Playbook[]
  activity: ActivityEntry[]
  periodStats: Record<PeriodDays, PeriodStats>
}

export interface GiftInput {
  giftId: string
  amount: number
  note: string
  notify: boolean
}

export interface MessageInput {
  channel: Channel
  subject?: string
  body: string
  scheduleAt: number | null
}

export interface ChaseInput {
  ownerId: string
  goal: string
  due: string
  note: string
}

export interface CampaignDraft {
  name: string
  segmentId: string
  giftId: string | null
  giftAmount: number
  channel: Campaign["channel"]
  body: string
  scheduleAt: number | null
  audience: number
  estCost: number
  revenueCost: number
}
