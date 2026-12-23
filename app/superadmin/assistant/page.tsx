"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { RefreshCw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { superadminApi, type AssistantAnalytics, type AssistantTenant } from "@/lib/superadmin-api"
import { Bone, EmptyState, Panel, Segmented, StatTile, num } from "../components/kit"
import { RevenueChart } from "../components/revenue-chart"

const rate = (part?: number, whole?: number) => (whole && whole > 0 ? `${Math.round((100 * (part ?? 0)) / whole)}%` : "—")

const periods = [7, 30, 90].map((v) => ({ v, l: `${v}D` }))
const tabs = [{ v: "overview", l: "Overview" }, { v: "tenants", l: "Tenants" }, { v: "quality", l: "Quality" }]

export default function AssistantPage() {
  return <Suspense fallback={<Bone className="h-56" />}><AssistantDashboard /></Suspense>
}

function AssistantDashboard() {
  const params = useSearchParams()
  const router = useRouter()
  const requested = params.get("tab")
  const tab = requested === "tenants" || requested === "quality" ? requested : "overview"
  const [days, setDays] = useState(30)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [analytics, setAnalytics] = useState<AssistantAnalytics | null>(null)
  const [tenants, setTenants] = useState<{ count: number; results: AssistantTenant[] } | null>(null)

  useEffect(() => {
    let current = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError(false)
      try {
        if (tab === "tenants") {
          const data = await superadminApi.getAssistantTenants(days, page, search)
          if (current) setTenants(data)
        } else {
          const data = await superadminApi.getAssistantAnalytics(tab, days)
          if (current) setAnalytics(data)
        }
      } catch {
        if (current) setError(true)
      } finally {
        if (current) setLoading(false)
      }
    }, tab === "tenants" ? 300 : 0)
    return () => { current = false; window.clearTimeout(timer) }
  }, [tab, days, page, search, refresh])

  function changeTab(value: string) {
    if (value === tab) return
    setLoading(true)
    setPage(1)
    router.replace(value === "overview" ? "/superadmin/assistant" : `/superadmin/assistant?tab=${value}`, { scroll: false })
  }

  const asOf = analytics?.latest_daily_data_as_of
  const stale = asOf ? Date.now() - new Date(asOf).getTime() > 7_200_000 : false
  const totals = analytics?.totals ?? {}
  const ratings = (totals.feedback_up ?? 0) + (totals.feedback_down ?? 0)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-white">
            <Sparkles className="h-6 w-6 text-violet-400" aria-hidden /> Assistant
          </h1>
          {tab !== "tenants" && asOf && (
            <p className={stale ? "mt-1 text-sm text-amber-300" : "mt-1 text-sm text-slate-400"}>
              Data as of {new Date(asOf).toLocaleString()}{stale ? " · Delayed" : ""}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Segmented label="Reporting period" value={days} options={periods} onChange={(value) => { setPage(1); setDays(value) }} />
          <Button variant="outline" size="icon" aria-label="Refresh assistant analytics" onClick={() => setRefresh((value) => value + 1)}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </header>
      <Segmented label="Assistant section" value={tab} options={tabs} onChange={changeTab} />
      {tab === "tenants" && (
        <input className="block w-full max-w-md rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus-visible:ring-2 focus-visible:ring-violet-500"
          aria-label="Search tenants" placeholder="Search tenants" value={search}
          onChange={(event) => { setPage(1); setSearch(event.target.value) }} />
      )}
      {loading ? <Bone className="h-56" /> : error ? (
        <Panel title="Analytics unavailable">
          <Button variant="outline" onClick={() => setRefresh((value) => value + 1)}>Try again</Button>
        </Panel>
      ) : tab === "tenants" ? (
        <Panel title="Tenant usage">
          {tenants?.results.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm tabular-nums">
                  <thead className="text-slate-400"><tr><th scope="col" className="p-2">Tenant</th><th scope="col" className="p-2 text-right">Questions</th><th scope="col" className="p-2 text-right">Helpful</th><th scope="col" className="p-2 text-right">Unanswered</th><th scope="col" className="p-2 text-right">Tokens</th></tr></thead>
                  <tbody>{tenants.results.map((tenant) => (
                    <tr key={tenant.tenant_id} className="border-t border-slate-800">
                      <th scope="row" className="p-2 font-medium"><Link className="text-violet-300 hover:underline" href={`/superadmin/tenants/${tenant.tenant_id}?tab=assistant`}>{tenant.name || tenant.subdomain}</Link></th>
                      <td className="p-2 text-right">{tenant.totals.questions == null ? "—" : num(tenant.totals.questions)}</td>
                      <td className="p-2 text-right">{(tenant.totals.feedback_up ?? 0) + (tenant.totals.feedback_down ?? 0) >= 5 ? rate(tenant.totals.feedback_up, (tenant.totals.feedback_up ?? 0) + (tenant.totals.feedback_down ?? 0)) : "—"}</td>
                      <td className="p-2 text-right">{rate(tenant.totals.unanswered, tenant.totals.classified_turns ?? tenant.totals.turns)}</td>
                      <td className="p-2 text-right">{tenant.totals.input_tokens == null ? "—" : num(tenant.totals.input_tokens + (tenant.totals.output_tokens ?? 0))}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <span className="text-sm text-slate-400">Page {page} of {Math.ceil(tenants.count / 20)}</span>
                <Button variant="outline" disabled={page * 20 >= tenants.count} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            </>
          ) : <EmptyState title="No tenants match the search" />}
        </Panel>
      ) : !analytics?.data_as_of ? <Panel><EmptyState title="No rollup data yet">Check again after the first hourly rollup.</EmptyState></Panel> : tab === "quality" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <CountPanel title="Topics" counts={analytics.topics} />
          <CountPanel title="Model attempts by status" counts={analytics.model_attempt_codes} />
          <CountPanel title="Tool outcomes" counts={Object.fromEntries(Object.entries(analytics.tools ?? {}).flatMap(([tool, counts]) => Object.entries(counts).map(([label, count]) => [`${tool} · ${label}`, count])))} />
          <CountPanel title="Limits and failures" counts={Object.fromEntries((analytics.events ?? []).map((event) => [`${event.kind} · ${event.code}`, event.count]))} />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile featured label="Questions" value={num(totals.questions)} foot={`${num((totals.input_tokens ?? 0) + (totals.output_tokens ?? 0))} tokens used`} />
            <StatTile label="Tenants using" value={num(analytics.tenants_using)} foot="Asked at least one question" />
            <StatTile label="Helpful" value={ratings >= 5 ? rate(totals.feedback_up, ratings) : "—"} foot={`Up-votes ÷ ratings · ${num(ratings)} ratings (shown from 5)`} />
            <StatTile label="Unanswered" value={rate(totals.unanswered, totals.classified_turns ?? totals.turns)} foot="Replies with no usable data: the next tools to build" />
          </div>
          <DailyUsage rows={analytics.daily ?? []} />
        </>
      )}
    </div>
  )
}

function CountPanel({ title, counts }: { title: string; counts?: Record<string, number> }) {
  const rows = Object.entries(counts ?? {}).sort((a, b) => b[1] - a[1])
  return <Panel title={title}>{rows.length ? (
    <dl className="divide-y divide-slate-800 text-sm">
      {rows.map(([name, count]) => <div key={name} className="flex justify-between gap-3 py-2"><dt className="min-w-0 break-words text-slate-300">{name}</dt><dd className="tabular-nums text-white">{num(count)}</dd></div>)}
    </dl>
  ) : <EmptyState title="No events recorded" />}</Panel>
}

function DailyUsage({ rows }: { rows: NonNullable<AssistantAnalytics["daily"]> }) {
  const sorted = [...rows].sort((a, b) => String(a.date).localeCompare(String(b.date)))
  return <Panel title="Questions per day" description="Across all tenants. Hover or use the arrow keys for each day.">{sorted.some((r) => (r.questions ?? 0) > 0) ? (
    <RevenueChart
      labels={sorted.map((r) => new Date(r.date).toLocaleDateString("en-KE", { day: "numeric", month: "short" }))}
      series={[{ key: "q", label: "Questions", color: "var(--chart-1, #8b5cf6)", values: sorted.map((r) => r.questions ?? 0) }]}
      format={(v) => `${num(v)} questions`}
      caption="Assistant questions per day across all tenants"
      height={200}
    />
  ) : <EmptyState title="No questions in this period" />}</Panel>
}
