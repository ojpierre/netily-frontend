"use client"

// Status pills for the tenant dashboard header: one subscription countdown
// (trial or renewal, never both) and the SMS balance with a one-tap top-up.
// Labels respond to the header's width (it is the @container), not the
// viewport, because the sidebar changes how much room the header has.
import Link from "next/link"
import { ArrowUpRight, Clock3, MessageSquareText, Plus } from "lucide-react"
import type { CompanySubscription, UsageStats } from "@/lib/types"
import { formatProviderMoney, providerBalanceAmount, providerInfo, type ProviderBalance } from "@/components/sms/provider-balance-sheet"

type Tone = "neutral" | "warning" | "danger"

const TONE: Record<Tone, string> = {
  neutral: "border-border bg-muted/50 text-foreground hover:bg-muted",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-800 hover:bg-amber-500/15 dark:text-amber-200",
  danger: "border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15",
}

const PILL =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs @min-[34rem]:gap-2 @min-[34rem]:px-3 font-semibold shadow-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

// ── Subscription countdown ──────────────────────────────────────────────────

export interface SubscriptionDeadline {
  at: Date
  kind: "trial" | "renewal"
}

/** The one date the header counts down to: trial end while on trial, otherwise the renewal date. */
export function subscriptionDeadline(sub: CompanySubscription | null, usage: UsageStats | null): SubscriptionDeadline | null {
  if (!sub || sub.never_expires) return null
  const onTrial = sub.status === "trial" || sub.status === "trialing" || (sub.is_trial && sub.status !== "active")
  const value = onTrial ? sub.trial_ends_at || sub.current_period_end : usage?.billing_cycle_end || sub.current_period_end
  if (!value) return null
  const at = new Date(value)
  return Number.isNaN(at.getTime()) ? null : { at, kind: onTrial ? "trial" : "renewal" }
}

/** ["3d", "4h"], ["4h", "10m"] or ["10m"]: two units at most, so it stays short and readable. */
function durationParts(ms: number): [string, string?] {
  const minutes = Math.floor(ms / 60000)
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  if (d > 0) return [`${d}d`, `${h}h`]
  if (h > 0) return [`${h}h`, `${m}m`]
  return [`${Math.max(1, m)}m`]
}

export function SubscriptionCountdown({ deadline, now }: { deadline: SubscriptionDeadline; now: Date }) {
  const left = deadline.at.getTime() - now.getTime()
  const days = left / 86400000
  const over = left <= 0
  const tone: Tone = over || days <= 1 ? "danger" : days <= 5 ? "warning" : "neutral"
  const trial = deadline.kind === "trial"
  const when = deadline.at.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

  const [first, second] = durationParts(left)
  const label = over ? (trial ? "Trial ended" : "Renewal due") : `${trial ? "Trial ends in" : "Renews in"} ${first}${second ? ` ${second}` : ""}`
  const exact = over ? `${trial ? "Trial ended" : "Renewal was due"} ${when}` : `${trial ? "Trial ends" : "Renews"} ${when}`

  return (
    // On the narrowest headers a distant renewal steps aside; one that is due soon always shows.
    <Link
      href="/admin/settings/billing"
      className={`${PILL} ${TONE[tone]} ${tone === "neutral" ? "hidden @min-[23rem]:inline-flex" : ""}`}
      title={exact}
      aria-label={`${label}. ${exact}. Open billing.`}
    >
      <Clock3 className={`h-4 w-4 shrink-0 ${tone === "neutral" ? "text-muted-foreground" : ""}`} aria-hidden="true" />
      {over ? (
        <span className="whitespace-nowrap">{label}</span>
      ) : (
        <span className="whitespace-nowrap">
          <span className="hidden @min-[64rem]:inline">{trial ? "Trial ends in " : "Renews in "}</span>
          <span className="tabular-nums">
            {first}
            {second && <span className="hidden @min-[23rem]:inline"> {second}</span>}
          </span>
        </span>
      )}
    </Link>
  )
}

// ── SMS balance ─────────────────────────────────────────────────────────────

/** Below this many units the pill turns amber as a nudge to top up. */
export const LOW_SMS_UNITS = 100

export function SmsBalanceButton({ units, onTopUp }: { units: number; onTopUp: () => void }) {
  const count = Math.max(0, Math.floor(units))
  const tone: Tone = count === 0 ? "danger" : count < LOW_SMS_UNITS ? "warning" : "neutral"
  return (
    <button
      type="button"
      onClick={onTopUp}
      className={`${PILL} ${TONE[tone]} @min-[23rem]:pr-1`}
      aria-label={`${count.toLocaleString()} SMS units left. Top up SMS.`}
      title="Buy SMS units"
    >
      <MessageSquareText className={`h-4 w-4 shrink-0 ${tone === "neutral" ? "text-primary" : ""}`} aria-hidden="true" />
      <span className="whitespace-nowrap tabular-nums">
        {/* "12K" on the narrowest headers, the exact count once there is room. */}
        <span className="@min-[23rem]:hidden">{count.toLocaleString(undefined, { notation: "compact", maximumFractionDigits: 1 })}</span>
        <span className="hidden @min-[23rem]:inline">{count.toLocaleString()}</span>
        <span className="hidden @min-[56rem]:inline"> SMS</span>
      </span>
      <span className="hidden h-7 min-w-7 items-center justify-center gap-1 rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground @min-[23rem]:inline-flex @min-[44rem]:px-2.5">
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden @min-[44rem]:inline">Top up</span>
      </span>
    </button>
  )
}

// ── Own-provider SMS balance ────────────────────────────────────────────────
// Same one-tap pattern as SmsBalanceButton, deliberately a different look:
// dashed outline and the provider's monogram, because the money sits in the
// tenant's own provider account rather than in Netily units.

export function ProviderBalanceButton({ balance, onOpen }: { balance: ProviderBalance; onOpen: () => void }) {
  const info = providerInfo(String(balance.provider))
  const amount = providerBalanceAmount(balance)
  const tone: Tone = amount == null ? "warning" : amount <= 0 ? "danger" : "neutral"
  const text = amount == null ? "Unavailable" : formatProviderMoney(amount, String(balance.currency))
  const shortText = amount == null ? "N/A" : amount.toLocaleString(undefined, { notation: "compact", maximumFractionDigits: 1 })
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${PILL} ${tone === "neutral" ? "border-dashed border-foreground/25 bg-background text-foreground hover:bg-muted/60" : TONE[tone]} pl-1 @min-[23rem]:pr-1`}
      aria-label={`${info.name} SMS balance: ${text}. Open balance details.`}
      title={`${info.name} SMS balance`}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground text-[10px] font-bold text-background" aria-hidden="true">
        {info.monogram}
      </span>
      {/* "12.3K" on phones (money amounts run long), the full amount and currency once there is room. */}
      <span className="whitespace-nowrap tabular-nums @min-[28rem]:hidden">{shortText}</span>
      <span className="hidden whitespace-nowrap tabular-nums @min-[28rem]:inline">{text}</span>
      <span className="hidden h-7 min-w-7 items-center justify-center gap-1 rounded-full border border-current/20 px-1.5 text-[11px] font-semibold @min-[23rem]:inline-flex @min-[44rem]:px-2">
        <span className="hidden @min-[44rem]:inline">Balance</span>
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </button>
  )
}
