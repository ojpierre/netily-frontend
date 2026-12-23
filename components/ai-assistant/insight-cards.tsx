"use client"

// "Netily Assistant noticed": the tenant dashboard's AI summary.
// One calm panel instead of a grid of tinted boxes: a header with counts and an
// "Ask about these" shortcut, then one row per insight with a severity rail, the
// headline number, the explanation and its actions. Payment failures also show
// what caused them (cancelled / timed out / wrong PIN / other) and what to do.
import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarClock,
  ChevronDown,
  CreditCard,
  EyeOff,
  Info,
  Lightbulb,
  MessageSquareText,
  Router as RouterIcon,
  Sparkles,
  Ticket,
} from "lucide-react"
import { aiApi, type AiClient, type AiInsight, type AiInsightSeverity } from "@/lib/ai-assistant-api"
import { cn } from "@/lib/utils"
import { askAssistant } from "./assistant-bus"

const KIND_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  expiring_soon: CalendarClock,
  expired_recently: CalendarClock,
  routers_offline: RouterIcon,
  payment_failures: CreditCard,
  sms_wallet_low: MessageSquareText,
  revenue_trend: BarChart3,
  idle_hotspot_plans: Ticket,
}

export const SEVERITY_STYLES: Record<
  AiInsightSeverity,
  { card: string; icon: string; dot: string; label: string; rail: string; pill: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  info: {
    card: "border-sky-500/25 bg-sky-500/[0.06]",
    icon: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
    rail: "bg-sky-500",
    pill: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    label: "For your info",
    Icon: Info,
  },
  warning: {
    card: "border-amber-500/30 bg-amber-500/[0.07]",
    icon: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    rail: "bg-amber-500",
    pill: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
    label: "Needs attention",
    Icon: AlertTriangle,
  },
  critical: {
    card: "border-red-500/35 bg-red-500/[0.07]",
    icon: "bg-red-500/12 text-red-700 dark:text-red-300",
    dot: "bg-red-500",
    rail: "bg-red-500",
    pill: "bg-red-500/12 text-red-700 dark:text-red-300",
    label: "Urgent",
    Icon: AlertOctagon,
  },
}

const SEVERITY_ORDER: Record<string, number> = { critical: 0, warning: 1, info: 2 }

export const sortInsights = (items: AiInsight[]) =>
  [...items].sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3))

// Failure causes: fixed hue per cause (never by rank), neutral grey for "other".
const CAUSE_STYLES: Record<string, { bar: string; dot: string }> = {
  cancelled: { bar: "bg-blue-600 dark:bg-blue-500", dot: "bg-blue-600 dark:bg-blue-500" },
  timeout: { bar: "bg-violet-600 dark:bg-violet-400", dot: "bg-violet-600 dark:bg-violet-400" },
  wrong_pin: { bar: "bg-teal-600 dark:bg-teal-400", dot: "bg-teal-600 dark:bg-teal-400" },
  other: { bar: "bg-slate-400 dark:bg-slate-500", dot: "bg-slate-400 dark:bg-slate-500" },
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null)
const fmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: 1 })

/** The one number that sums up an insight, shown large on the right. */
function headline(insight: AiInsight): { value: string; caption: string } | null {
  const f = insight.facts ?? {}
  switch (insight.kind) {
    case "payment_failures": {
      const r = num(f.today_rate_pct)
      return r == null ? null : { value: `${fmt(r)}%`, caption: "failed today" }
    }
    case "expiring_soon": {
      const n = num(f.count_7d)
      return n == null ? null : { value: fmt(n), caption: "expire in 7 days" }
    }
    case "expired_recently": {
      const n = num(f.count_7d)
      return n == null ? null : { value: fmt(n), caption: "lapsed this week" }
    }
    case "routers_offline": {
      const n = num(f.offline_count)
      const t = num(f.total_routers)
      return n == null ? null : { value: t ? `${fmt(n)}/${fmt(t)}` : fmt(n), caption: "routers offline" }
    }
    case "sms_wallet_low": {
      const n = num(f.wallet_units)
      return n == null ? null : { value: fmt(n), caption: "SMS units left" }
    }
    case "revenue_trend": {
      const c = num(f.change_pct)
      return c == null ? null : { value: `${c > 0 ? "+" : ""}${fmt(c)}%`, caption: "vs last week" }
    }
    case "idle_hotspot_plans": {
      const n = num(f.count)
      return n == null ? null : { value: fmt(n), caption: "idle plans" }
    }
    default:
      return null
  }
}

const ASK: Record<string, string> = {
  payment_failures: "Why are payments failing today, and what should I do first?",
  expiring_soon: "Which subscribers expire this week, and how do I get them to renew?",
  expired_recently: "Who lapsed this week, and how can I win them back?",
  routers_offline: "Which routers are offline, and what should I check first?",
  sms_wallet_low: "How long will my SMS balance last, and how much should I top up?",
  revenue_trend: "Why did my revenue change this week?",
  idle_hotspot_plans: "Which hotspot plans aren't selling, and what should I do with them?",
}

export interface InsightCardsProps {
  /** Rows shown before "Show all" (default 3). */
  limit?: number
  className?: string
  /** Heading of the panel. Pass null to hide the header. */
  title?: string | null
  /** Override the API client (tests/previews). */
  client?: Pick<AiClient, "getInsights" | "dismissInsight">
  /** Provide insights directly instead of fetching. */
  initialInsights?: AiInsight[]
  /** Called when an action link is followed. */
  onAction?: (insight: AiInsight) => void
}

/**
 * Renders nothing while loading, on error (including 404 when the backend isn't
 * deployed) or when empty, so it never shows an error state on the dashboard.
 */
export function InsightCards({
  limit = 3,
  className,
  title = "Netily Assistant noticed",
  client = aiApi,
  initialInsights,
  onAction,
}: InsightCardsProps) {
  const [items, setItems] = useState<AiInsight[] | null>(initialInsights ? sortInsights(initialInsights) : null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    if (initialInsights) return
    let alive = true
    client
      .getInsights()
      .then((res) => alive && setItems(Array.isArray(res) ? sortInsights(res) : []))
      .catch(() => alive && setItems([]))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dismiss = useCallback(
    (insight: AiInsight) => {
      setItems((cur) => (cur ? cur.filter((i) => i.id !== insight.id) : cur))
      client.dismissInsight(insight.id).catch(() => {
        setItems((cur) => {
          if (!cur || cur.some((i) => i.id === insight.id)) return cur
          return sortInsights([...cur, insight])
        })
      })
    },
    [client],
  )

  if (!items || items.length === 0) return null
  const visible = showAll ? items : items.slice(0, limit)
  const hidden = items.length - visible.length
  const counts = items.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.severity]: (acc[i.severity] ?? 0) + 1 }), {})

  return (
    <section
      aria-label="Assistant insights"
      className={cn(
        "overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-sm animate-in fade-in-0 duration-300 motion-reduce:animate-none",
        className,
      )}
    >
      {title !== null && (
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/60 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 text-primary ring-1 ring-primary/15">
              <Sparkles className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-foreground">{title}</h2>
              <p className="text-xs text-muted-foreground">
                {items.length} {items.length === 1 ? "thing" : "things"} worth a look
              </p>
            </div>
          </div>
          <ul className="flex flex-wrap items-center gap-1.5" aria-label="By urgency">
            {(["critical", "warning", "info"] as AiInsightSeverity[])
              .filter((s) => counts[s])
              .map((s) => (
                <li key={s} className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium", SEVERITY_STYLES[s].pill)}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", SEVERITY_STYLES[s].dot)} aria-hidden />
                  {counts[s]} {SEVERITY_STYLES[s].label.toLowerCase()}
                </li>
              ))}
          </ul>
          <button
            type="button"
            onClick={() => askAssistant("Explain what you noticed today and what I should do first.")}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-xs font-medium text-foreground outline-none transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
            Ask about these
          </button>
        </header>
      )}

      <ul className="divide-y divide-border/60">
        {visible.map((insight) => (
          <InsightRow key={insight.id} insight={insight} onDismiss={dismiss} onAction={onAction} />
        ))}
      </ul>

      {(hidden > 0 || showAll) && items.length > limit && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="flex w-full items-center justify-center gap-1.5 border-t border-border/60 px-4 py-2.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-muted/40 hover:text-foreground focus-visible:bg-muted/40"
        >
          {showAll ? "Show fewer" : `Show ${hidden} more`}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform motion-reduce:transition-none", showAll && "rotate-180")} aria-hidden />
        </button>
      )}
    </section>
  )
}

function InsightRow({
  insight,
  onDismiss,
  onAction,
}: {
  insight: AiInsight
  onDismiss: (i: AiInsight) => void
  onAction?: (i: AiInsight) => void
}) {
  const sev = SEVERITY_STYLES[insight.severity] ?? SEVERITY_STYLES.info
  const KindIcon = KIND_ICONS[insight.kind] ?? sev.Icon
  const href = insight.action?.href
  const safeHref = href && href.startsWith("/") && !href.startsWith("//") ? href : null
  const stat = headline(insight)
  const titleId = `insight-${insight.id.replace(/[^A-Za-z0-9_-]/g, "-")}`

  return (
    <li aria-labelledby={titleId} className="relative px-4 py-4 sm:px-5">
      <span className={cn("absolute inset-y-3 left-0 w-1 rounded-r-full", sev.rail)} aria-hidden />
      <div className="flex gap-3.5">
        <span className={cn("mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl", sev.icon)}>
          <KindIcon className="h-[18px] w-[18px]" aria-hidden />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className={cn("mb-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", sev.pill)}>
                {sev.label}
              </span>
              <p id={titleId} className="text-sm font-semibold leading-snug text-foreground">
                {insight.title}
              </p>
            </div>
            {stat && (
              <div className="shrink-0 text-right">
                <p className="text-xl font-semibold leading-none tabular-nums tracking-tight text-foreground">{stat.value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{stat.caption}</p>
              </div>
            )}
          </div>

          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{insight.body}</p>

          {insight.breakdown && insight.breakdown.some((b) => b.count > 0) && (
            <CauseBreakdown items={insight.breakdown} note={insight.breakdown_note} />
          )}

          {insight.tip && (
            <p className="mt-3 flex gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs leading-relaxed text-foreground/90">
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden />
              <span>
                <span className="font-semibold">What to do: </span>
                {insight.tip}
              </span>
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {insight.action && safeHref && (
              <Link
                href={safeHref}
                onClick={() => onAction?.(insight)}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {insight.action.label}
                <ArrowRight className="h-3 w-3" aria-hidden />
              </Link>
            )}
            <button
              type="button"
              onClick={() => askAssistant(ASK[insight.kind] ?? `Tell me more about this: ${insight.title}. What should I do?`)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Sparkles className="h-3 w-3" aria-hidden />
              Ask why
            </button>
            <button
              type="button"
              onClick={() => onDismiss(insight)}
              aria-label={`Hide for today: ${insight.title}`}
              title="Hide for 24 hours"
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted-foreground/80 outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <EyeOff className="h-3 w-3" aria-hidden />
              <span className="hidden sm:inline">Hide for today</span>
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}

/** Segmented bar + legend for failed-payment causes. Colour is never the only signal: every segment has a labelled count. */
function CauseBreakdown({ items, note }: { items: { key: string; label: string; count: number }[]; note?: string }) {
  const total = items.reduce((s, i) => s + i.count, 0)
  if (!total) return null
  const pct = (n: number) => Math.round((100 * n) / total)

  return (
    <figure className="mt-3 rounded-lg border border-border/60 p-3">
      <figcaption className="mb-2 flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">Why they failed</span>
        <span className="tabular-nums text-muted-foreground">{total} failed</span>
      </figcaption>
      <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label={items.map((i) => `${i.label}: ${i.count}`).join(", ")}>
        {items
          .filter((i) => i.count > 0)
          .map((i) => (
            <span
              key={i.key}
              title={`${i.label}: ${i.count} (${pct(i.count)}%)`}
              className={cn("h-full first:rounded-l-full last:rounded-r-full", (CAUSE_STYLES[i.key] ?? CAUSE_STYLES.other).bar)}
              style={{ width: `${(100 * i.count) / total}%`, minWidth: 6 }}
            />
          ))}
      </div>
      <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2 2xl:grid-cols-4">
        {items.map((i) => (
          <div key={i.key} className={cn("flex min-w-0 items-center gap-1.5", i.count === 0 && "opacity-50")}>
            <span className={cn("h-2 w-2 shrink-0 rounded-full", (CAUSE_STYLES[i.key] ?? CAUSE_STYLES.other).dot)} aria-hidden />
            <dt className="truncate text-muted-foreground">{i.label}</dt>
            <dd className="ml-auto shrink-0 font-semibold tabular-nums text-foreground">
              {i.count}
              <span className="ml-1 font-normal text-muted-foreground">{pct(i.count)}%</span>
            </dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-2 text-[11px] text-muted-foreground">{note}</p>}
    </figure>
  )
}
