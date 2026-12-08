"use client"

import React, { useMemo, useState } from "react"
import {
  AlertTriangle, Boxes, CreditCard, Gauge, LifeBuoy, Receipt, RefreshCw, Router as RouterIcon,
  Sparkles, TrendingDown, TrendingUp, Users, Wallet, Wifi, FileText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Tenant, TenantInsights, TenantStats } from "@/lib/superadmin-api"
import {
  cx, Delta, EmptyState, eyebrow, fdate, focusRing, money, num, Panel, Pill, Segmented, StatTile, statusTone, titleCase, type Tone,
} from "./kit"
import { ChartLegend, RevenueChart } from "./revenue-chart"
import { TenantNotificationContactsCard } from "./tenant-notification-contacts"
import type { NetworkView } from "./tenant-data-tabs"

const C_PPPOE = "var(--color-violet-500)"
const C_HOTSPOT = "var(--color-violet-300)"
const C_LINE = "var(--color-violet-400)"

function ScoreRing({ score, tone }: { score: number; tone: Tone }) {
  const r = 52
  const c = 2 * Math.PI * r
  const arc = c * 0.75
  const pct = Math.max(0, Math.min(100, score))
  const stroke = tone === "good" ? "var(--color-emerald-400)" : tone === "warn" ? "var(--color-amber-400)" : tone === "bad" ? "var(--color-red-400)" : C_LINE
  return (
    <div className="relative mx-auto h-36 w-36" role="img" aria-label={`Growth score ${pct} out of 100`}>
      <svg viewBox="0 0 140 140" className="h-full w-full" style={{ transform: "rotate(135deg)" }} aria-hidden>
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--color-slate-800)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${arc} ${c}`} />
        <circle cx="70" cy="70" r={r} fill="none" stroke={stroke} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * arc} ${c}`}
          className="transition-[stroke-dasharray] duration-700 motion-reduce:transition-none" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
        <span className="text-3xl font-semibold tabular-nums text-white">{pct}</span>
        <span className="text-[11px] text-slate-400">out of 100</span>
      </div>
    </div>
  )
}

export function TenantOverviewTab({ tenant, stats, ins, insErr, refreshing, onRetry, onGo }: {
  tenant: Tenant
  stats: TenantStats | null
  ins: TenantInsights | null
  insErr: string
  refreshing: boolean
  onRetry: () => void
  onGo: (tab: string, network?: NetworkView) => void
}) {
  const [mode, setMode] = useState<"combined" | "pppoe" | "hotspot">("combined")
  const [range, setRange] = useState<6 | 12>(12)
  const cur = !ins || ins.currency === "KES" ? "KSh" : ins.currency
  const fmt = (v: number) => money(v, cur)

  const months = useMemo(() => (ins ? ins.monthly.slice(-range) : []), [ins, range])
  const chart = useMemo(() => {
    const labels = months.map((m) => m.label)
    if (mode === "pppoe") return { labels, stacked: false, series: [{ key: "pppoe", label: "PPPoE", color: C_LINE, values: months.map((m) => m.pppoe) }] }
    if (mode === "hotspot") return { labels, stacked: false, series: [{ key: "hotspot", label: "Hotspot", color: C_LINE, values: months.map((m) => m.hotspot) }] }
    const series = [
      { key: "pppoe", label: "PPPoE", color: C_PPPOE, values: months.map((m) => m.pppoe) },
      { key: "hotspot", label: "Hotspot", color: C_HOTSPOT, values: months.map((m) => m.hotspot) },
    ]
    // "Other" only when there is any, so the legend never lists an empty series.
    if (months.some((m) => (m.other || 0) > 0)) {
      series.push({ key: "other", label: "Other", color: "var(--color-slate-400)", values: months.map((m) => m.other || 0) })
    }
    return { labels, stacked: true, series }
  }, [months, mode])

  const projection = useMemo(() => {
    if (!ins || !ins.projection.actual.length) return null
    const pts = [...ins.projection.actual, ...ins.projection.projected]
    return { labels: pts.map((p) => p.label), values: pts.map((p) => p.value), split: ins.projection.actual.length - 1 }
  }, [ins])

  const sub = ins?.subscription
  const monthName = ins?.monthly.length
    ? new Date(`${ins.monthly[ins.monthly.length - 1].key}-01T12:00:00`).toLocaleString("en-KE", { month: "long" })
    : "This month"
  const signalTone: Tone = !ins ? "neutral" : ins.signal.score >= 70 ? "good" : ins.signal.score >= 40 ? "warn" : "bad"
  const usage = sub?.max_subscribers ? Math.min(100, Math.round(((ins?.tenant.active_subscribers ?? 0) / sub.max_subscribers) * 100)) : null

  const ops: { label: string; value: number; sub?: string; icon: typeof Users; go?: () => void }[] = stats
    ? [
        { label: "Customers", value: stats.customers, sub: `${num(stats.customers_active ?? 0)} active`, icon: Users },
        { label: "Routers", value: stats.routers, sub: `${num(stats.routers_online ?? 0)} online`, icon: RouterIcon, go: () => onGo("network", "routers") },
        { label: "PPPoE users", value: stats.pppoe_users ?? 0, sub: `${num(stats.pppoe_active ?? 0)} active`, icon: Users, go: () => onGo("network", "pppoe") },
        { label: "Hotspot users", value: stats.hotspot_users ?? 0, sub: `${num(stats.hotspot_active ?? 0)} active`, icon: Wifi, go: () => onGo("network", "hotspot") },
        { label: "Equipment", value: stats.equipment_items ?? 0, sub: `${num(stats.equipment_in_use ?? 0)} in use`, icon: Boxes, go: () => onGo("network", "equipment") },
        { label: "Invoices", value: stats.invoices, icon: FileText },
        { label: "Open tickets", value: stats.support_tickets_open ?? 0, icon: LifeBuoy },
      ]
    : []

  return (
    <div className="space-y-4">
      {!ins && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden />
            <div className="text-sm">
              <p className="font-semibold text-amber-100">Revenue insights are not available</p>
              <p className="mt-0.5 text-amber-100/80">{insErr || "The insights service did not respond."} Operational figures below are still current.</p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={onRetry} disabled={refreshing} className="border-amber-500/40 bg-transparent text-amber-100 hover:bg-amber-500/15 hover:text-white">
            <RefreshCw className={cx("mr-1.5 h-3.5 w-3.5", refreshing && "animate-spin")} aria-hidden />Try again
          </Button>
        </div>
      )}

      {ins && (
        <>
          {/* Revenue headline */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile featured label={`Revenue · ${monthName}`} icon={Wallet} value={fmt(ins.revenue.current_month)}
              foot={<><Delta v={ins.revenue.mom_pct} /><span>vs last month</span></>} />
            <StatTile label="PPPoE revenue" icon={RouterIcon} value={fmt(ins.revenue.pppoe)}
              foot={<><Delta v={ins.revenue.pppoe_mom_pct} /><span>· {ins.revenue.pppoe_share}% of total</span></>} />
            <StatTile label="Hotspot revenue" icon={Wifi} value={fmt(ins.revenue.hotspot)}
              foot={<><Delta v={ins.revenue.hotspot_mom_pct} /><span>· {ins.revenue.hotspot_share}% of total</span></>} />
            <StatTile label="Annual run rate" icon={TrendingUp} value={fmt(ins.revenue.run_rate)}
              foot={<><Delta v={ins.revenue.yoy_pct} /><span>year on year</span></>} />
          </div>

          {/* Growth chart + scaling signal */}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <Panel
              title="Revenue collected"
              description="What this ISP collected from its own customers each month."
              icon={TrendingUp}
              action={
                <div className="flex flex-wrap gap-2">
                  <Segmented label="Revenue type" value={mode} onChange={setMode}
                    options={[{ v: "combined", l: "All" }, { v: "pppoe", l: "PPPoE" }, { v: "hotspot", l: "Hotspot" }]} />
                  <Segmented label="Range" value={range} onChange={setRange} options={[{ v: 6, l: "6M" }, { v: 12, l: "12M" }]} />
                </div>
              }
            >
              <RevenueChart labels={chart.labels} series={chart.series} stacked={chart.stacked} format={fmt}
                caption={`Monthly revenue, last ${range} months`} height={270} />
              <ChartLegend
                items={chart.series.map((s) => ({ label: s.label, color: s.color }))}
                note={chart.stacked ? "Stacked: the top edge is total revenue" : `Amounts in ${cur}`}
              />
            </Panel>

            <Panel title="Growth score" icon={Gauge} description="How strongly this tenant is growing."
              action={<Pill tone={signalTone} dot>{ins.signal.badge || titleCase(ins.signal.label)}</Pill>}>
              <ScoreRing score={ins.signal.score} tone={signalTone} />
              <p className="mt-2 text-center text-sm font-semibold text-white">{ins.signal.label}</p>
              {ins.signal.summary && <p className="mx-auto mt-1 max-w-[16rem] text-center text-xs leading-relaxed text-slate-400">{ins.signal.summary}</p>}
              <dl className="mt-4 space-y-2.5 border-t border-slate-800 pt-4 text-sm">
                {([
                  ["Revenue growth", <Delta key="a" v={ins.signal.revenue_growth_yoy} suffix=" YoY" />],
                  ["Subscriber growth", <Delta key="b" v={ins.signal.subscriber_growth_yoy} suffix=" YoY" />],
                  ["Revenue per user", <Delta key="c" v={ins.signal.arpu_change_pct} />],
                  ["Churn", <span key="d" className="text-xs font-semibold tabular-nums text-slate-200">{ins.signal.churn_rate != null ? `${ins.signal.churn_rate}%` : "No data"}</span>],
                ] as [string, React.ReactNode][]).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-3"><dt className="text-slate-400">{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
            </Panel>
          </div>

          {/* Projection + Netily subscription */}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
            <Panel
              title={<>Revenue forecast <Sparkles className="h-3.5 w-3.5 text-violet-300" aria-hidden /></>}
              description="Next five months if the current trend holds."
              action={ins.projection.forecast_value != null ? (
                <div className="text-right">
                  <p className={eyebrow}>{ins.projection.forecast_label || "Next month"}</p>
                  <p className="text-sm font-semibold tabular-nums text-white">{fmt(ins.projection.forecast_value)}</p>
                </div>
              ) : undefined}
            >
              {projection ? (
                <>
                  <RevenueChart labels={projection.labels} split={projection.split} format={fmt}
                    series={[{ key: "rev", label: "Revenue", color: C_LINE, values: projection.values }]}
                    caption="Actual and projected monthly revenue" height={190} />
                  <ChartLegend
                    items={[{ label: "Actual", color: C_LINE }, { label: "Projected", color: C_LINE, dashed: true }]}
                    note={`${ins.projection.confidence}% confidence`}
                  />
                </>
              ) : (
                <EmptyState icon={TrendingUp} title="Not enough history yet">A forecast needs at least three months of revenue.</EmptyState>
              )}
            </Panel>

            <Panel title="Netily subscription" icon={CreditCard}
              action={sub?.exists ? <Pill tone={statusTone(sub.status)} dot>{sub.status === "active" ? "Paid up" : titleCase(sub.status)}</Pill> : undefined}>
              {!sub?.exists ? (
                <EmptyState icon={CreditCard} title="No plan yet" action={
                  <Button size="sm" onClick={() => onGo("settings")} className="bg-violet-600 text-white hover:bg-violet-500">Set up in Settings</Button>
                }>This tenant has not chosen a Netily plan.</EmptyState>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-lg font-semibold text-white">{sub.plan_name}</p>
                    <p className="text-xs text-slate-400">
                      {sub.max_subscribers ? `Up to ${num(sub.max_subscribers)} subscribers` : sub.plan_description || "Unlimited subscribers"}
                    </p>
                    <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight text-white">
                      {fmt(sub.price || 0)}
                      <span className="ml-1 text-sm font-normal text-slate-400">/ {sub.billing_period === "yearly" ? "year" : "month"}{sub.is_metered ? " (estimated)" : ""}</span>
                    </p>
                  </div>
                  {usage !== null && (
                    <div>
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>Plan usage</span>
                        <span className={cx("tabular-nums", usage >= 90 ? "text-amber-300" : "text-slate-300")}>{num(ins.tenant.active_subscribers)} of {num(sub.max_subscribers)} · {usage}%</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={usage} aria-valuemin={0} aria-valuemax={100} aria-label="Plan usage">
                        <div className={cx("h-full rounded-full", usage >= 90 ? "bg-amber-400" : "bg-violet-500")} style={{ width: `${usage}%` }} />
                      </div>
                      {usage >= 90 && <p className="mt-1.5 text-xs text-amber-300">Close to the plan limit: a good moment to suggest an upgrade.</p>}
                    </div>
                  )}
                  <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-800 bg-slate-800 text-sm">
                    {([
                      ["Lifetime paid", fmt(sub.lifetime_paid || 0)],
                      ["Next billing", fdate(sub.next_billing, { day: "numeric", month: "short", year: "numeric" })],
                      ["Paid on time", sub.reliability_pct != null ? `${sub.reliability_pct}% of cycles` : "No data"],
                      ["Earns vs plan cost", sub.revenue_multiple != null ? `${sub.revenue_multiple}×` : "No data"],
                    ] as [string, string][]).map(([k, v]) => (
                      <div key={k} className="bg-slate-900 p-3">
                        <dt className="text-[11px] text-slate-400">{k}</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-white">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </Panel>
          </div>

          {/* Customer base */}
          <div className="grid gap-4 md:grid-cols-3">
            <StatTile label="Active subscribers" icon={Users} value={num(ins.stats.active_subscribers)}
              foot={`${num(ins.stats.new_this_month)} joined this month`} />
            <StatTile label="Revenue per user" icon={Gauge} value={money(ins.stats.arpu, cur)}
              foot={<><Delta v={ins.stats.arpu_change_pct} /><span>vs last month</span></>} />
            <StatTile label="Monthly churn" icon={TrendingDown} value={ins.stats.churn_rate != null ? `${ins.stats.churn_rate}%` : "No data"}
              foot="Services terminated this month" />
          </div>
        </>
      )}

      {/* Operations */}
      {stats && (
        <section aria-label="Operations">
          <h3 className={cx(eyebrow, "mb-2 px-1")}>Inside their workspace</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {ops.map((o) => {
              const inner = (
                <>
                  <o.icon className="h-4 w-4 text-slate-500" aria-hidden />
                  <p className="mt-2 text-xl font-semibold tabular-nums text-white">{num(o.value)}</p>
                  <p className="text-xs text-slate-300">{o.label}</p>
                  {o.sub && <p className="text-[11px] text-slate-500">{o.sub}</p>}
                </>
              )
              const cls = "rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 text-left"
              return o.go ? (
                <button key={o.label} type="button" onClick={o.go} className={cx(cls, "transition-colors hover:border-slate-700 hover:bg-slate-900", focusRing)} title={`View ${o.label.toLowerCase()}`}>
                  {inner}
                </button>
              ) : (
                <div key={o.label} className={cls}>{inner}</div>
              )
            })}
          </div>
        </section>
      )}

      {/* Payments + contacts */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel
          title="Payments to Netily"
          icon={Receipt}
          description={`Subscription payments made by ${tenant.company_name}.`}
          action={
            <button type="button" onClick={() => onGo("billing")} className={cx("rounded-md text-xs font-medium text-violet-300 hover:text-violet-200", focusRing)}>
              Billing details →
            </button>
          }
        >
          {sub?.payments?.length ? (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-slate-800 bg-slate-950/40 text-left">
                    {["Reference", "Period", "Plan", "Paid on", "Amount", "Status"].map((h, i) => (
                      <th key={h} scope="col" className={cx("whitespace-nowrap px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500", i === 4 && "text-right")}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  {sub.payments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-xs text-violet-300">{p.reference}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs">{p.period_start ? fdate(p.period_start, { month: "short", year: "numeric" }) : "—"}</td>
                      <td className="px-5 py-3 text-xs">{p.plan_name}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-400">{fdate(p.paid_on)}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold tabular-nums">{cur} {num(p.amount)}</td>
                      <td className="px-5 py-3"><Pill tone="good" dot>Paid</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={Receipt} title="No payments yet">Completed subscription payments will appear here.</EmptyState>
          )}
        </Panel>
        <TenantNotificationContactsCard tenantId={tenant.id} />
      </div>
    </div>
  )
}
