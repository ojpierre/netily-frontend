"use client"

import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { kes, kesShort, toneText } from "@/lib/retention/format"
import type { Member, PeriodDays, PeriodStats, RetentionConfig, Tone } from "@/lib/retention/types"
import { Sparkline } from "./parts"

interface Tile {
  key: string
  label: string
  value: string
  sub: string
  delta?: { text: string; good: boolean }
  spark: number[]
  tone: Tone
}

export function KpiStrip({
  loading,
  config,
  members,
  stats,
  period,
  chaseCount,
}: {
  loading: boolean
  config: RetentionConfig
  members: Member[]
  stats?: PeriodStats
  period: PeriodDays
  chaseCount: number
}) {
  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-busy="true" aria-label="Loading key figures">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className={cn("h-[112px] rounded-xl", i === 4 && "col-span-2 lg:col-span-1", i > 1 && "hidden sm:block")} />
        ))}
      </div>
    )
  }

  const atRisk = members.filter((m) => m.segments.includes("at_risk"))
  const expiredWin = members.filter((m) => m.expiryDays < 0 && m.expiryDays >= -period && m.kind !== "Trial")
  const atRiskCount = stats.atRisk ?? atRisk.length
  const atRiskValue = stats.atRiskValue ?? atRisk.reduce((s, m) => s + m.monthlyValue, 0)
  const expiredCount = stats.expired ?? expiredWin.length
  const expiredValue = stats.expiredValue ?? expiredWin.reduce((s, m) => s + m.monthlyValue, 0)
  const atRiskDelta = stats.atRiskDelta ?? 0
  const expiredDelta = stats.expiredDelta ?? 0

  const tiles: Tile[] = [
    {
      key: "retention",
      label: config.kpiLabels.retention,
      value: `${stats.retentionRate.toFixed(1)}%`,
      sub: `vs previous ${period} days`,
      delta: { text: `${stats.retentionDelta >= 0 ? "+" : ""}${stats.retentionDelta.toFixed(1)} pts`, good: stats.retentionDelta >= 0 },
      spark: stats.sparkRetention,
      tone: "emerald",
    },
    {
      key: "atrisk",
      label: config.kpiLabels.atRisk,
      value: String(atRiskCount),
      sub: `${kesShort(atRiskValue)} a month at risk`,
      delta: { text: `${atRiskDelta > 0 ? "+" : ""}${atRiskDelta} vs last week`, good: atRiskDelta <= 0 },
      spark: stats.sparkAtRisk,
      tone: "amber",
    },
    {
      key: "expired",
      label: period === 30 ? config.kpiLabels.expired : config.kpiLabels.expired.replace("30", String(period)),
      value: String(expiredCount),
      sub: `${kesShort(expiredValue)} at stake`,
      delta: { text: `${expiredDelta > 0 ? "+" : ""}${expiredDelta} vs previous ${period} days`, good: expiredDelta <= 0 },
      spark: stats.sparkExpired,
      tone: "rose",
    },
    {
      key: "winbacks",
      label: config.kpiLabels.winbacks,
      value: String(stats.winbacks),
      sub: `${kes(stats.recovered)} renewal revenue`,
      delta: {
        text: `${(stats.winbacksDelta ?? 0) >= 0 ? "+" : ""}${stats.winbacksDelta ?? 0} vs last month`,
        good: (stats.winbacksDelta ?? 0) >= 0,
      },
      spark: stats.sparkWinbacks,
      tone: "sky",
    },
    {
      key: "chase",
      label: config.kpiLabels.chase,
      value: String(chaseCount),
      sub: `${config.entityPlural} being worked`,
      spark: stats.sparkChase,
      tone: "violet",
    },
  ]

  return (
    // Phones: one swipeable row so segments stay above the fold. sm+: grid.
    <div
      role="region"
      aria-label="Key retention figures"
      tabIndex={0}
      className="-mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5 [&::-webkit-scrollbar]:hidden"
    >
      {tiles.map((t, i) => (
        <div
          key={t.key}
          className={cn(
            "flex w-[42vw] min-w-[150px] shrink-0 snap-start flex-col justify-between rounded-xl border border-border/70 bg-card/95 p-3.5 shadow-sm transition-shadow hover:shadow-md sm:w-auto sm:min-w-0 sm:shrink sm:p-4",
            i === 4 && "sm:col-span-2 lg:col-span-1",
          )}
        >
          <p className="min-w-0 text-xs font-medium leading-snug text-muted-foreground">{t.label}</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">{t.value}</span>
            {t.delta && (
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold",
                  t.delta.good ? toneText.emerald : toneText.rose,
                )}
              >
                {t.delta.good ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
                <span className="sr-only">{t.delta.good ? "Improving: " : "Worsening: "}</span>
                {t.delta.text}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">{t.sub}</p>
          <div className="mt-1.5 -mb-1 [&>div]:h-7 sm:[&>div]:h-9">
            <Sparkline data={t.spark} tone={t.tone} />
          </div>
        </div>
      ))}
    </div>
  )
}
