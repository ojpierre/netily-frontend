"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Activity, LoaderCircle, Search, Users, Wallet, Wifi } from "lucide-react"
import { retentionRequest } from "@/lib/retention/api"

type HotspotRow = {
  id: string
  name: string
  phone: string
  email: string
  username: string
  sessions: number
  activeSessions: number
  spend: number
  lastSeen: string | null
  lastPurchase: string | null
  latestExpiry: string | null
}

type HotspotResponse = {
  summary: { customers: number; activeCustomers: number; purchases30d: number; revenue: number }
  results: HotspotRow[]
  page: number
  pageSize: number
  total: number
}

const kes = (value: number) => new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(value)
const dateLabel = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value)) : "—"

export function HotspotRetentionDashboard() {
  const [data, setData] = useState<HotspotResponse | null>(null)
  const [rows, setRows] = useState<HotspotRow[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const requestVersion = useRef(0)

  useEffect(() => {
    const version = ++requestVersion.current
    let cancelled = false
    const timer = window.setTimeout(() => {
      setLoading(true)
      setLoadingMore(false)
      setRows([])
      setError(null)
      const search = query.trim() ? `&q=${encodeURIComponent(query.trim())}` : ""
      retentionRequest<HotspotResponse>(`hotspot-dataset/?limit=100&page=1${search}`)
        .then((response) => {
          if (cancelled) return
          setData(response)
          setRows(response.results)
          setPage(1)
          setError(null)
        })
        .catch((reason) => {
          if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load hotspot retention data.")
        })
        .finally(() => { if (!cancelled) setLoading(false) })
    }, query ? 250 : 0)
    return () => { cancelled = true; window.clearTimeout(timer) }
  }, [query])

  const loadMore = async () => {
    if (!data || loadingMore || rows.length >= data.total) return
    const version = requestVersion.current
    setLoadingMore(true)
    try {
      const search = query.trim() ? `&q=${encodeURIComponent(query.trim())}` : ""
      const next = await retentionRequest<HotspotResponse>(`hotspot-dataset/?limit=100&page=${page + 1}${search}`)
      if (version !== requestVersion.current) return
      setRows((previous) => [...previous, ...next.results])
      setPage(next.page)
    } catch (reason) {
      if (version === requestVersion.current) setError(reason instanceof Error ? reason.message : "Could not load more hotspot users.")
    } finally {
      if (version === requestVersion.current) setLoadingMore(false)
    }
  }

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return term ? rows.filter((row) => [row.name, row.phone, row.email, row.username].some((value) => value.toLowerCase().includes(term))) : rows
  }, [query, rows])

  const cards = [
    { label: "Hotspot customers", value: data?.summary.customers ?? 0, icon: Users, hint: "With at least one paid access session" },
    { label: "Active now", value: data?.summary.activeCustomers ?? 0, icon: Wifi, hint: "At least one unexpired active session" },
    { label: "Buyers · 30 days", value: data?.summary.purchases30d ?? 0, icon: Activity, hint: "Customers with paid access sessions created in the last 30 days" },
    { label: "Recorded spend", value: kes(data?.summary.revenue ?? 0), icon: Wallet, hint: "Paid, active, and expired sessions" },
  ]

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between text-sm text-muted-foreground"><span>{card.label}</span><card.icon className="size-4" aria-hidden /></div>
            <div className="mt-3 text-2xl font-semibold tabular-nums text-foreground">{loading ? "—" : card.value}</div>
            <p className="mt-1 text-xs text-muted-foreground">{card.hint}</p>
          </motion.div>
        ))}
      </div>

      {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">Hotspot data could not be loaded: {error}</div>}

      <section className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="font-semibold text-foreground">Hotspot users</h2><p className="text-sm text-muted-foreground">Prepaid access history and customer activity</p></div>
          <label className="relative block w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search phone, email, username" className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="px-4 py-3 font-medium">User</th><th className="px-4 py-3 font-medium">Sessions</th><th className="px-4 py-3 font-medium">Active</th><th className="px-4 py-3 font-medium">Spend</th><th className="px-4 py-3 font-medium">Last seen</th><th className="px-4 py-3 font-medium">Latest expiry</th></tr></thead>
            <tbody className="divide-y divide-border/60">
              {loading && <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground"><LoaderCircle className="mr-2 inline size-4 animate-spin" />Loading hotspot users…</td></tr>}
              {!loading && filtered.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3"><div className="font-medium text-foreground">{row.name}</div><div className="text-xs text-muted-foreground">{row.username || row.email || row.phone || "No contact details"}</div></td>
                  <td className="px-4 py-3 tabular-nums">{row.sessions}</td><td className="px-4 py-3 tabular-nums">{row.activeSessions}</td><td className="px-4 py-3 tabular-nums">{kes(row.spend)}</td><td className="px-4 py-3 text-muted-foreground">{dateLabel(row.lastSeen)}</td><td className="px-4 py-3 text-muted-foreground">{dateLabel(row.latestExpiry)}</td>
                </tr>
              ))}
              {!loading && !error && filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">{query ? "No hotspot users match this search." : "No paid hotspot sessions found for this tenant."}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-2 border-t border-border/70 px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>Showing {rows.length} loaded of {data?.total ?? 0} matching users</span>
          {data && rows.length < data.total && <button type="button" onClick={loadMore} disabled={loadingMore} className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 font-medium text-foreground hover:bg-muted disabled:opacity-60">{loadingMore && <LoaderCircle className="size-4 animate-spin" />}Load more</button>}
        </div>
      </section>
    </div>
  )
}
