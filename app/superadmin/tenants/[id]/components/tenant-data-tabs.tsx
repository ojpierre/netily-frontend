"use client"

import React, { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  AlertTriangle, Boxes, ChevronLeft, ChevronRight, RefreshCw, Router as RouterIcon, ScrollText, Search, Users, Wifi,
  type LucideIcon,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  superadminApi,
  type TenantRouter, type PPPoEUser, type HotspotUser,
  type InventoryItem, type AuditLogEntry, type PaginatedResponse,
} from "@/lib/superadmin-api"
import { Bone, cx, EmptyState, fdatetime, focusRing, inputCls, Pill, StatusPill, titleCase } from "./kit"

const PAGE_SIZE = 20

function formatBytes(b: number | null | undefined) {
  if (!b) return "0 B"
  const s = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.min(Math.floor(Math.log(b) / Math.log(1024)), s.length - 1)
  return `${parseFloat((b / Math.pow(1024, i)).toFixed(1))} ${s[i]}`
}

type Col<T> = { h: string; cell: (r: T) => React.ReactNode; cls?: string; align?: "right" }

function PagedTable<T extends { id: string | number }>({
  title, description, icon: Icon, fetcher, cols, searchPlaceholder, paginated = true, extra, toolbar, emptyText,
}: {
  title: string
  description?: string
  icon: LucideIcon
  fetcher: (p: Record<string, string>) => Promise<PaginatedResponse<T>>
  cols: Col<T>[]
  searchPlaceholder?: string
  paginated?: boolean
  extra?: Record<string, string>
  toolbar?: React.ReactNode
  emptyText?: string
}) {
  const [rows, setRows] = useState<T[]>([])
  const [count, setCount] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [reload, setReload] = useState(0)
  const extraKey = JSON.stringify(extra || {})
  const fetcherRef = useRef(fetcher)
  useLayoutEffect(() => { fetcherRef.current = fetcher })

  useEffect(() => { setPage(1) }, [extraKey, search])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError("")
    const t = setTimeout(async () => {
      try {
        const params: Record<string, string> = { page: String(page), ...(extra || {}) }
        if (search) params.search = search
        const res = await fetcherRef.current(params)
        if (!alive) return
        setRows(res.results)
        setCount(res.count)
      } catch (e) {
        if (alive) setError(e instanceof Error && e.message ? e.message : `Could not load ${title.toLowerCase()}.`)
      } finally {
        if (alive) setLoading(false)
      }
    }, search ? 300 : 0)
    return () => { alive = false; clearTimeout(t) }
    // `extra` is compared through extraKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, extraKey, reload, title])

  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE))
  const filtered = !!search || Object.keys(extra || {}).length > 0

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/70" aria-busy={loading}>
      <header className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Icon className="h-4 w-4 text-violet-400" aria-hidden />
            {title}
            {!loading && !error && <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-300">{count.toLocaleString("en-KE")}</span>}
          </h3>
          {description && <p className="mt-1 text-xs text-slate-400">{description}</p>}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {toolbar}
          {searchPlaceholder && (
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className={cx("h-9 pl-9", inputCls)}
              />
            </div>
          )}
        </div>
      </header>

      {loading ? (
        <div className="space-y-2 border-t border-slate-800 p-4 sm:p-5">
          {Array.from({ length: 5 }).map((_, i) => <Bone key={i} className="h-9" />)}
        </div>
      ) : error ? (
        <div className="border-t border-slate-800">
          <EmptyState
            icon={AlertTriangle}
            title={`Could not load ${title.toLowerCase()}`}
            action={
              <Button size="sm" variant="outline" onClick={() => setReload((r) => r + 1)} className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800">
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Try again
              </Button>
            }
          >
            {error}
          </EmptyState>
        </div>
      ) : rows.length === 0 ? (
        <div className="border-t border-slate-800">
          <EmptyState icon={Icon} title={filtered ? "Nothing matches" : `No ${title.toLowerCase()} yet`}>
            {filtered ? "Try a different search or clear the filter." : emptyText}
          </EmptyState>
        </div>
      ) : (
        <div className="overflow-x-auto border-t border-slate-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-950/40 text-left">
                {cols.map((c) => (
                  <th key={c.h} scope="col" className={cx("whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:px-5", c.align === "right" && "text-right")}>
                    {c.h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {rows.map((r) => (
                <tr key={r.id} className="text-slate-200 transition-colors hover:bg-slate-800/40">
                  {cols.map((c) => (
                    <td key={c.h} className={cx("px-4 py-3 sm:px-5", c.align === "right" && "text-right tabular-nums", c.cls)}>{c.cell(r)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginated && pages > 1 && !loading && !error && (
        <footer className="flex items-center justify-between gap-3 border-t border-slate-800 px-4 py-3 sm:px-5">
          <p className="text-xs tabular-nums text-slate-400">Page {page} of {pages}</p>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:bg-slate-800 hover:text-white" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:bg-slate-800 hover:text-white" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </footer>
      )}
    </section>
  )
}

const mono = "font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-xs text-slate-300"
const muted = "whitespace-nowrap text-xs text-slate-400"
const dash = (v: React.ReactNode) => v || <span className="text-slate-500">—</span>
const yesNo = (on: boolean) => (on ? <Pill tone="good">On</Pill> : <span className="text-xs text-slate-500">Off</span>)

export function RoutersTab({ tenantId }: { tenantId: string }) {
  return (
    <PagedTable<TenantRouter>
      title="Routers" icon={RouterIcon} paginated={false}
      description="MikroTik routers this tenant has connected to Netily."
      emptyText="Routers appear here once the tenant adds one in their dashboard."
      fetcher={async () => {
        const r = await superadminApi.getTenantRouters(tenantId)
        return { count: r.length, page: 1, page_size: r.length, results: r }
      }}
      cols={[
        { h: "Name", cell: (r) => <span className="font-medium text-white">{r.name}</span> },
        { h: "Status", cell: (r) => <StatusPill status={r.status} /> },
        { h: "IP address", cell: (r) => dash(r.ip_address), cls: mono },
        { h: "Model", cell: (r) => dash(r.model) },
        { h: "Users", cell: (r) => `${r.active_users} / ${r.total_users}`, align: "right" },
        { h: "PPPoE", cell: (r) => yesNo(r.enable_pppoe) },
        { h: "Hotspot", cell: (r) => yesNo(r.enable_hotspot) },
        { h: "RouterOS", cell: (r) => dash(r.routeros_version), cls: mono },
        { h: "Last seen", cell: (r) => fdatetime(r.last_seen), cls: muted },
      ]}
    />
  )
}

export function PPPoETab({ tenantId }: { tenantId: string }) {
  return (
    <PagedTable<PPPoEUser>
      title="PPPoE users" icon={Users} searchPlaceholder="Search username or IP"
      emptyText="No PPPoE accounts on this tenant's routers."
      fetcher={(p) => superadminApi.getTenantPPPoEUsers(tenantId, p)}
      cols={[
        { h: "Username", cell: (u) => <span className="font-medium text-white">{u.username}</span> },
        { h: "Status", cell: (u) => <StatusPill status={u.status} /> },
        { h: "Remote IP", cell: (u) => dash(u.remote_address), cls: mono },
        { h: "Caller ID", cell: (u) => dash(u.caller_id), cls: mono },
        { h: "Profile", cell: (u) => dash(u.profile) },
        { h: "Router", cell: (u) => dash(u.router_name), cls: "text-xs text-violet-300" },
        { h: "Down", cell: (u) => formatBytes(u.bytes_in), align: "right" },
        { h: "Up", cell: (u) => formatBytes(u.bytes_out), align: "right" },
        { h: "Last seen", cell: (u) => fdatetime(u.last_seen), cls: muted },
      ]}
    />
  )
}

export function HotspotTab({ tenantId }: { tenantId: string }) {
  return (
    <PagedTable<HotspotUser>
      title="Hotspot users" icon={Wifi} searchPlaceholder="Search username or MAC"
      emptyText="No hotspot sessions on this tenant's routers."
      fetcher={(p) => superadminApi.getTenantHotspotUsers(tenantId, p)}
      cols={[
        { h: "Username", cell: (u) => <span className="font-medium text-white">{u.username}</span> },
        { h: "Status", cell: (u) => <StatusPill status={u.status} /> },
        { h: "MAC", cell: (u) => dash(u.mac_address), cls: mono },
        { h: "IP", cell: (u) => dash(u.ip_address), cls: mono },
        { h: "Profile", cell: (u) => dash(u.profile) },
        { h: "Router", cell: (u) => dash(u.router_name), cls: "text-xs text-violet-300" },
        { h: "Down", cell: (u) => formatBytes(u.bytes_in), align: "right" },
        { h: "Up", cell: (u) => formatBytes(u.bytes_out), align: "right" },
        { h: "Last seen", cell: (u) => fdatetime(u.last_seen), cls: muted },
      ]}
    />
  )
}

export function InventoryTab({ tenantId }: { tenantId: string }) {
  return (
    <PagedTable<InventoryItem>
      title="Equipment" icon={Boxes}
      emptyText="The tenant has not recorded any equipment."
      fetcher={(p) => superadminApi.getTenantInventory(tenantId, p)}
      cols={[
        { h: "Name", cell: (i) => <span className="font-medium text-white">{i.name}</span> },
        { h: "Status", cell: (i) => <StatusPill status={i.status} /> },
        { h: "Type", cell: (i) => dash(i.type_name) },
        { h: "Model", cell: (i) => dash(i.model) },
        { h: "Serial", cell: (i) => dash(i.serial_number), cls: mono },
        { h: "Location", cell: (i) => dash(i.location) },
        { h: "MAC", cell: (i) => dash(i.mac_address), cls: mono },
        { h: "Warranty ends", cell: (i) => (i.warranty_expiry ? new Date(i.warranty_expiry).toLocaleDateString("en-KE") : dash(null)), cls: muted },
      ]}
    />
  )
}

export type NetworkView = "routers" | "pppoe" | "hotspot" | "equipment"
const NETWORK_VIEWS: { id: NetworkView; label: string; icon: LucideIcon; count?: (s: NetworkCounts) => number | undefined }[] = [
  { id: "routers", label: "Routers", icon: RouterIcon, count: (s) => s.routers },
  { id: "pppoe", label: "PPPoE", icon: Users, count: (s) => s.pppoe },
  { id: "hotspot", label: "Hotspot", icon: Wifi, count: (s) => s.hotspot },
  { id: "equipment", label: "Equipment", icon: Boxes, count: (s) => s.equipment },
]
export type NetworkCounts = { routers?: number; pppoe?: number; hotspot?: number; equipment?: number }

/** Routers, PPPoE, hotspot and equipment in one tab, with a sub-switch. */
export function NetworkTab({ tenantId, view, onView, counts }: {
  tenantId: string; view: NetworkView; onView: (v: NetworkView) => void; counts: NetworkCounts
}) {
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Network views" className="flex gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70 p-1 [scrollbar-width:none]">
        {NETWORK_VIEWS.map((v) => {
          const on = v.id === view
          const c = v.count?.(counts)
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onView(v.id)}
              className={cx(
                "flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                focusRing,
                on ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-200",
              )}
            >
              <v.icon className="h-4 w-4" aria-hidden />
              {v.label}
              {c !== undefined && <span className={cx("rounded-full px-1.5 text-[11px] tabular-nums", on ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-400")}>{c.toLocaleString("en-KE")}</span>}
            </button>
          )
        })}
      </div>
      {view === "routers" && <RoutersTab tenantId={tenantId} />}
      {view === "pppoe" && <PPPoETab tenantId={tenantId} />}
      {view === "hotspot" && <HotspotTab tenantId={tenantId} />}
      {view === "equipment" && <InventoryTab tenantId={tenantId} />}
    </div>
  )
}

const ACTION_TONE: Record<string, "good" | "info" | "bad" | "accent" | "neutral"> = {
  create: "good", update: "info", delete: "bad", login: "accent", view: "neutral",
}

export function AuditTab({ tenantId }: { tenantId: string }) {
  const [action, setAction] = useState("all")
  return (
    <PagedTable<AuditLogEntry>
      title="Audit log" icon={ScrollText} searchPlaceholder="Search user, record or IP"
      description="Every change made inside this tenant's workspace."
      emptyText="Actions taken in the tenant's dashboard are recorded here."
      extra={action === "all" ? {} : { action }}
      toolbar={
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger className={cx("h-9 w-36", inputCls)} aria-label="Filter by action"><SelectValue placeholder="Action" /></SelectTrigger>
          <SelectContent>
            {["all", "create", "update", "delete", "login", "view"].map((a) => (
              <SelectItem key={a} value={a}>{a === "all" ? "All actions" : titleCase(a)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      fetcher={(p) => superadminApi.getTenantAuditLog(tenantId, p)}
      cols={[
        { h: "When", cell: (e) => fdatetime(e.timestamp), cls: muted },
        { h: "User", cell: (e) => dash(e.actor_email) },
        { h: "Action", cell: (e) => <Pill tone={ACTION_TONE[(e.action || "").toLowerCase()] ?? "neutral"}>{titleCase(e.action)}</Pill> },
        { h: "Record", cell: (e) => <span className="text-slate-300">{e.model_name}</span> },
        { h: "Details", cell: (e) => <span className="block max-w-[260px] truncate" title={e.object_repr || undefined}>{dash(e.object_repr)}</span> },
        { h: "IP", cell: (e) => dash(e.ip_address), cls: mono },
      ]}
    />
  )
}
