"use client"

// Superadmin home. Read top to bottom it answers, in order:
//   1. What is coming up?                (renewals this week, trials ending, tenants, users)
//   2. What needs me today?              (overdue and due-soon tenants)
//   3. What is due after that?           (renewal calendar for the next 14 days)
//   4. Where does every tenant stand?    (filterable subscription health)
//   5. What just happened?               (payments, leads, activity)
import React, { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Gauge,
  Mail,
  Hourglass,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react"
import { PlatformWrappedBanner } from "@/components/wrapped/platform-wrapped-banner"
import {
  superadminApi,
  type ActivityItem,
  type DashboardKPI,
  type LeadItem,
  type LeadStats,
  type SubscriptionPayment,
  type TenantSubscriptionHealth,
} from "@/lib/superadmin-api"
import {
  Bone,
  EmptyState,
  Panel,
  Pill,
  Segmented,
  StatTile,
  cx,
  eyebrow,
  fdate,
  fdatetime,
  focusRing,
  money,
  num,
  statusTone,
  titleCase,
} from "./components/kit"

type HealthFilter = "all" | "active" | "trial" | "overdue" | "inactive"

const OVERDUE = ["expired", "past_due", "trial_expired"]
const INACTIVE = ["inactive", "cancelled", "suspended"]
const HEALTH_PREVIEW = 8

const healthLabel: Record<string, string> = {
  active: "Active",
  trial: "Trial",
  past_due: "Past due",
  expired: "Expired",
  trial_expired: "Trial expired",
  suspended: "Suspended",
  cancelled: "Inactive",
  inactive: "Inactive",
}

function billingText(t: TenantSubscriptionHealth) {
  const d = t.days_left
  if (d === null || d === undefined) return "No billing date"
  if (d < 0) return `${Math.abs(d)}d overdue`
  if (d === 0) return "Due today"
  return `${d}d left`
}

/** Overdue first (longest first), then soonest due, then the rest. */
function urgency(t: TenantSubscriptionHealth) {
  if (OVERDUE.includes(t.status)) return -10000 + (t.days_left ?? 0)
  if (t.days_left === null || t.days_left === undefined) return 100000
  return t.days_left
}

const UPCOMING_DAYS = 14
const isDueWithin = (t: TenantSubscriptionHealth, days: number) =>
  ["active", "trial"].includes(t.status) && t.days_left !== null && t.days_left !== undefined && t.days_left >= 0 && t.days_left <= days

export default function SuperAdminDashboardPage() {
  const [kpi, setKpi] = useState<DashboardKPI | null>(null)
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [payments, setPayments] = useState<SubscriptionPayment[]>([])
  const [leads, setLeads] = useState<LeadItem[]>([])
  const [leadStats, setLeadStats] = useState<LeadStats | null>(null)
  const [filter, setFilter] = useState<HealthFilter>("all")
  const [showAllHealth, setShowAllHealth] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")
  const [loadedAt, setLoadedAt] = useState<Date | null>(null)

  const fetchData = useCallback(async (initial = false) => {
    if (initial) setLoading(true)
    else setRefreshing(true)
    setError("")
    const [dash, act, pays, leadList, leadSt] = await Promise.allSettled([
      superadminApi.getDashboard(),
      superadminApi.getActivity(10),
      superadminApi.getPayments({ page_size: "6", ordering: "-created_at", source: "platform" }),
      superadminApi.getLeads({ page_size: "5" }),
      superadminApi.getLeadStats(),
    ])
    if (dash.status === "fulfilled") setKpi(dash.value)
    else setError("Platform totals could not be loaded. The other sections are still up to date.")
    setActivity(act.status === "fulfilled" ? act.value : [])
    setPayments(pays.status === "fulfilled" ? ((pays.value as { results?: SubscriptionPayment[] }).results ?? []) : [])
    setLeads(leadList.status === "fulfilled" ? ((leadList.value as { results?: LeadItem[] }).results ?? []) : [])
    setLeadStats(leadSt.status === "fulfilled" ? (leadSt.value as LeadStats) : null)
    setLoadedAt(new Date())
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    fetchData(true)
  }, [fetchData])

  const health = useMemo(() => kpi?.tenant_subscription_health ?? [], [kpi])
  const counts = useMemo(
    () => ({
      all: health.length,
      active: health.filter((t) => t.status === "active").length,
      trial: health.filter((t) => t.status === "trial").length,
      overdue: health.filter((t) => OVERDUE.includes(t.status)).length,
      inactive: health.filter((t) => INACTIVE.includes(t.status)).length,
    }),
    [health],
  )

  // Today's to-do: overdue tenants and renewals due within 3 days, biggest money first.
  const attention = useMemo(() => {
    const rows = health.filter(
      (t) => OVERDUE.includes(t.status) || (["active", "trial"].includes(t.status) && t.days_left !== null && t.days_left <= 3),
    )
    return rows.sort((a, b) => Number(b.mrr || 0) - Number(a.mrr || 0) || urgency(a) - urgency(b))
  }, [health])

  const filtered = useMemo(() => {
    const rows = health.filter((t) => {
      if (filter === "all") return true
      if (filter === "overdue") return OVERDUE.includes(t.status)
      if (filter === "inactive") return INACTIVE.includes(t.status)
      return t.status === filter
    })
    return rows.sort((a, b) => urgency(a) - urgency(b))
  }, [health, filter])
  const shownHealth = showAllHealth ? filtered : filtered.slice(0, HEALTH_PREVIEW)

  // Renewals and trial ends, soonest first. Counts and dates only, no money.
  const dueThisWeek = useMemo(
    () => health.filter((t) => t.status === "active" && isDueWithin(t, 7)).sort((a, b) => (a.days_left ?? 0) - (b.days_left ?? 0)),
    [health],
  )
  const trialsEnding = useMemo(
    () => health.filter((t) => t.status === "trial" && isDueWithin(t, 3)).sort((a, b) => (a.days_left ?? 0) - (b.days_left ?? 0)),
    [health],
  )
  const upcoming = useMemo(
    () => health.filter((t) => isDueWithin(t, UPCOMING_DAYS)).sort((a, b) => (a.days_left ?? 0) - (b.days_left ?? 0)),
    [health],
  )
  const paying = counts.active
  const today = new Date().toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "long" })

  if (loading) return <DashboardSkeleton />

  return (
    <div className="space-y-6">
      <PlatformWrappedBanner />

      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={eyebrow}>{today}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Platform overview</h1>
        </div>
        <div className="flex items-center gap-3">
          {loadedAt && (
            <span className="text-xs text-slate-500" aria-live="polite">
              Updated {loadedAt.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            type="button"
            onClick={() => fetchData(false)}
            disabled={refreshing}
            className={cx(
              "inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 px-3 text-sm text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-60",
              focusRing,
            )}
          >
            <RefreshCw className={cx("h-4 w-4", refreshing && "animate-spin motion-reduce:animate-none")} aria-hidden />
            Refresh
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}

      {/* 1. Headline numbers */}
      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          featured
          label="Renewals due in 7 days"
          value={num(dueThisWeek.length)}
          icon={CalendarClock}
          onClick={() => setFilter("active")}
          title="Show active tenants in Subscription health"
          foot={
            dueThisWeek[0] ? (
              <span className="truncate">Next: {dueThisWeek[0].company_name} · {billingText(dueThisWeek[0])}</span>
            ) : (
              "No renewals this week"
            )
          }
        />
        <StatTile
          label="Trials ending in 3 days"
          value={num(trialsEnding.length)}
          icon={Hourglass}
          onClick={() => setFilter("trial")}
          title="Show trial tenants in Subscription health"
          foot={
            trialsEnding[0] ? (
              <span className="truncate">Next: {trialsEnding[0].company_name} · {billingText(trialsEnding[0])}</span>
            ) : (
              <>{num(counts.trial)} on trial in total</>
            )
          }
        />
        <StatTile
          label="Tenants"
          value={num(kpi?.total_tenants ?? 0)}
          icon={Building2}
          onClick={() => setFilter("all")}
          title="Show every tenant in Subscription health"
          foot={
            <>
              <span className="text-emerald-400">{num(counts.active)} active</span>·<span className="text-amber-300">{num(counts.trial)} trial</span>·
              <span className={counts.overdue ? "text-red-400" : undefined}>{num(counts.overdue)} overdue</span>
            </>
          }
        />
        <StatTile
          label="Platform users"
          value={num(kpi?.total_users ?? 0)}
          icon={Users}
          foot={<>{num(kpi?.recent_signups ?? 0)} new this month</>}
        />
      </section>

      {/* 2 + 3. Needs attention and the renewal calendar */}
      <div className="grid gap-6 xl:grid-cols-5">
        <Panel
          className="xl:col-span-2"
          title="Needs attention"
          icon={AlertTriangle}
          description={
            attention.length
              ? `${attention.length} tenant${attention.length === 1 ? "" : "s"} overdue or due within 3 days`
              : "Overdue tenants and renewals due within 3 days"
          }
          bodyClassName="px-2 pb-2 pt-3"
        >
          {attention.length ? (
            <ul className="divide-y divide-slate-800/80">
              {attention.slice(0, 6).map((t) => {
                const overdue = OVERDUE.includes(t.status)
                return (
                  <li key={t.id}>
                    <Link
                      href={`/superadmin/tenants/${t.id}`}
                      className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-800/50", focusRing)}
                    >
                      <span className={cx("h-2 w-2 shrink-0 rounded-full", overdue ? "bg-red-400" : "bg-amber-400")} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-white">{t.company_name}</span>
                        <span className={cx("text-xs", overdue ? "text-red-300" : "text-amber-200")}>
                          {healthLabel[t.status] ?? titleCase(t.status)} · {billingText(t)}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-semibold tabular-nums text-slate-100">{money(Number(t.mrr || 0))}</span>
                        <span className="text-[11px] text-slate-500">MRR</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <EmptyState icon={CheckCircle2} title="Everyone is paid up">
              No tenant is overdue and no renewal is due in the next 3 days.
            </EmptyState>
          )}
          {attention.length > 6 && (
            <button
              type="button"
              onClick={() => {
                setFilter("overdue")
                document.getElementById("subscription-health")?.scrollIntoView({ behavior: "smooth", block: "start" })
              }}
              className={cx("mt-1 w-full rounded-lg px-3 py-2 text-xs font-medium text-violet-300 hover:bg-slate-800/50", focusRing)}
            >
              See all {attention.length} in Subscription health
            </button>
          )}
        </Panel>

        <Panel
          className="xl:col-span-3"
          title="Coming up"
          icon={CalendarClock}
          description={`Renewals and trial ends in the next ${UPCOMING_DAYS} days, soonest first`}
          bodyClassName="px-2 pb-2 pt-3"
        >
          {upcoming.length ? (
            <ul className="divide-y divide-slate-800/80">
              {upcoming.slice(0, 8).map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/superadmin/tenants/${t.id}`}
                    className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-800/50", focusRing)}
                  >
                    <span className="w-14 shrink-0 text-xs tabular-nums text-slate-400">{t.subscription_expiry ? fdate(t.subscription_expiry, { day: "numeric", month: "short" }) : "—"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-100">{t.company_name}</span>
                      <span className="block truncate text-xs text-slate-500">{t.subscription_plan || "No plan"}</span>
                    </span>
                    <Pill tone={statusTone(t.status)}>{t.status === "trial" ? "Trial ends" : "Renews"}</Pill>
                    <span className="w-16 shrink-0 text-right text-xs tabular-nums text-slate-300">{billingText(t)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CheckCircle2} title="Nothing due soon">
              No renewals or trial ends in the next {UPCOMING_DAYS} days.
            </EmptyState>
          )}
          {upcoming.length > 8 && (
            <p className="px-3 pt-2 text-xs text-slate-500">
              +{upcoming.length - 8} more · see Subscription health below
            </p>
          )}
        </Panel>
      </div>

      {/* 4. Subscription health */}
      <Panel
        title="Subscription health"
        icon={Gauge}
        description="Every tenant's subscription, most urgent first"
        action={
          <Segmented<HealthFilter>
            label="Filter tenants by subscription status"
            value={filter}
            onChange={(v) => {
              setFilter(v)
              setShowAllHealth(false)
            }}
            options={[
              { v: "all", l: `All ${counts.all}` },
              { v: "active", l: `Active ${counts.active}` },
              { v: "trial", l: `Trial ${counts.trial}` },
              { v: "overdue", l: `Overdue ${counts.overdue}` },
              { v: "inactive", l: `Inactive ${counts.inactive}` },
            ]}
          />
        }
        bodyClassName="px-0 pb-2 pt-3"
      >
        <div id="subscription-health" className="scroll-mt-24 overflow-x-auto">
          {filtered.length ? (
            <table className="w-full text-sm">
              <caption className="sr-only">Tenant subscriptions</caption>
              <thead>
                <tr className="border-b border-slate-800 text-left">
                  <th scope="col" className={cx(eyebrow, "px-5 py-2 font-semibold")}>Tenant</th>
                  <th scope="col" className={cx(eyebrow, "hidden px-3 py-2 font-semibold sm:table-cell")}>Status</th>
                  <th scope="col" className={cx(eyebrow, "hidden px-3 py-2 font-semibold md:table-cell")}>Plan</th>
                  <th scope="col" className={cx(eyebrow, "hidden px-3 py-2 text-right font-semibold sm:table-cell")}>MRR</th>
                  <th scope="col" className={cx(eyebrow, "px-5 py-2 text-right font-semibold")}>
                    <span className="sm:hidden">MRR · </span>Billing
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {shownHealth.map((t) => (
                  <tr key={t.id} className="group transition-colors hover:bg-slate-800/40">
                    <td className="max-w-0 px-5 py-3 sm:max-w-none">
                      <Link href={`/superadmin/tenants/${t.id}`} className={cx("block min-w-0 rounded", focusRing)}>
                        <span className="block truncate font-medium text-white group-hover:text-violet-200">{t.company_name}</span>
                        <span className="block truncate text-xs text-slate-500">{t.subdomain}.netily.co.ke</span>
                        <span className="mt-1.5 block sm:hidden">
                          <Pill tone={statusTone(t.status)} dot>{healthLabel[t.status] ?? titleCase(t.status)}</Pill>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden px-3 py-3 sm:table-cell">
                      <Pill tone={statusTone(t.status)} dot>{healthLabel[t.status] ?? titleCase(t.status)}</Pill>
                    </td>
                    <td className="hidden px-3 py-3 text-slate-300 md:table-cell">{t.subscription_plan || "—"}</td>
                    <td className="hidden px-3 py-3 text-right font-medium tabular-nums text-slate-100 sm:table-cell">{money(Number(t.mrr || 0))}</td>
                    <td
                      className={cx(
                        "px-5 py-3 text-right tabular-nums",
                        t.days_left !== null && t.days_left < 0 ? "font-medium text-red-300" : t.days_left !== null && t.days_left <= 3 ? "text-amber-200" : "text-slate-300",
                      )}
                      title={t.subscription_expiry ? `Renews ${fdate(t.subscription_expiry)}` : undefined}
                    >
                      <span className="block font-medium text-slate-100 sm:hidden">{money(Number(t.mrr || 0))}</span>
                      <span className="whitespace-nowrap">{billingText(t)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState icon={Gauge} title="No tenants in this view">
              Choose another filter to see more tenants.
            </EmptyState>
          )}
        </div>
        {filtered.length > HEALTH_PREVIEW && (
          <div className="flex items-center justify-between border-t border-slate-800 px-5 pt-2">
            <span className="text-xs text-slate-500">
              Showing {shownHealth.length} of {filtered.length}
            </span>
            <button
              type="button"
              onClick={() => setShowAllHealth((v) => !v)}
              aria-expanded={showAllHealth}
              className={cx("rounded-md px-2 py-1.5 text-xs font-medium text-violet-300 hover:text-violet-200", focusRing)}
            >
              {showAllHealth ? "Show fewer" : `Show all ${filtered.length}`}
            </button>
          </div>
        )}
      </Panel>

      {/* 5. What just happened */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Recent payments"
          icon={CreditCard}
          description="Latest subscription payments"
          action={<ViewAll href="/superadmin/subscription-payments" />}
          bodyClassName="px-2 pb-2 pt-3"
        >
          {payments.length ? (
            <ul className="divide-y divide-slate-800/70">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{p.company_name || "Unknown"}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {p.plan_name || "Subscription"} · {titleCase(p.payment_method) || "M-Pesa"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-semibold tabular-nums text-emerald-300">{money(Number(p.amount || 0))}</span>
                    <span className="text-[11px] text-slate-500">{fdate(p.completed_at || p.created_at, { day: "numeric", month: "short" })}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={CreditCard} title="No payments yet" />
          )}
        </Panel>

        <Panel
          title="Leads"
          icon={UserPlus}
          description={leadStats ? `${num(leadStats.total)} all time` : "Website enquiries"}
          action={<ViewAll href="/superadmin/leads" />}
          bodyClassName="px-2 pb-2 pt-3"
        >
          {leadStats && (
            <dl className="mx-3 mb-2 grid grid-cols-3 gap-2">
              {[
                ["7 days", leadStats.last_7_days],
                ["30 days", leadStats.last_30_days],
                ["This month", leadStats.this_month],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-lg bg-slate-950/50 px-2 py-2 text-center">
                  <dd className="text-base font-semibold tabular-nums text-white">{num(Number(v))}</dd>
                  <dt className="text-[10px] text-slate-500">{k}</dt>
                </div>
              ))}
            </dl>
          )}
          {leads.length ? (
            <ul className="divide-y divide-slate-800/70">
              {leads.map((l) => (
                <li key={l.id} className="flex items-start gap-3 px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{l.name}</span>
                    <span className="flex min-w-0 items-center gap-1 text-xs text-slate-400">
                      <Mail className="h-3 w-3 shrink-0 text-slate-500" aria-hidden />
                      <span className="truncate">{l.company_name || l.email}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-slate-500">{fdate(l.created_at, { day: "numeric", month: "short" })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={UserPlus} title="No leads yet" />
          )}
        </Panel>

        <Panel
          title="Activity"
          icon={Activity}
          description="Recent platform events"
          action={<ViewAll href="/superadmin/activity" />}
          bodyClassName="px-2 pb-2 pt-3"
        >
          {activity.length ? (
            <ol className="relative px-3">
              {activity.slice(0, 7).map((a, i) => (
                <li key={i} className="relative flex gap-3 pb-3 last:pb-1">
                  <span className="relative mt-1.5 flex flex-col items-center" aria-hidden>
                    <span className={cx("h-2 w-2 rounded-full", a.type === "login" ? "bg-sky-400" : "bg-emerald-400")} />
                    {i < Math.min(activity.length, 7) - 1 && <span className="mt-1 w-px flex-1 bg-slate-800" style={{ minHeight: 24 }} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs leading-snug text-slate-200">{a.detail}</span>
                    <span className="text-[11px] text-slate-500">
                      {a.actor} · {fdatetime(a.timestamp)}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon={Activity} title="No activity yet" />
          )}
        </Panel>
      </div>
    </div>
  )
}

function ViewAll({ href }: { href: string }) {
  return (
    <Link href={href} className={cx("inline-flex items-center gap-1 rounded-md text-xs font-medium text-violet-300 hover:text-violet-200", focusRing)}>
      View all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
    </Link>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="space-y-2">
        <Bone className="h-3 w-40" />
        <Bone className="h-7 w-64" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Bone key={i} className="h-[124px] rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <Bone className="h-80 rounded-2xl xl:col-span-2" />
        <Bone className="h-80 rounded-2xl xl:col-span-3" />
      </div>
      <Bone className="h-96 rounded-2xl" />
    </div>
  )
}
