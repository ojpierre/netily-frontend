"use client"

/*
 * Superadmin › Tenants › [tenant]
 *
 * Built from ./components/kit.tsx with slate/violet classes, so it follows the
 * active superadmin theme (see app/superadmin/superadmin-theme.tsx).
 * The open tab is kept in the URL (?tab=network&view=pppoe), so refresh, back
 * and shared links land on the same view.
 */

import React, { useCallback, useEffect, useRef, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import {
  AlertTriangle, ArrowLeft, Building2, CalendarClock, ChevronDown, CreditCard, ExternalLink, Gift, Globe, Loader2,
  LogIn, MapPin, MoreHorizontal, Network, Pause, Play, RefreshCw, ScrollText, Settings2, Trash2, Users, Wallet,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { superadminApi, type Tenant, type TenantInsights, type TenantStats } from "@/lib/superadmin-api"
import { Bone, cx, EmptyState, fdate, focusRing, num, Pill, statusTone, titleCase, type Tone } from "./components/kit"
import { TenantOverviewTab } from "./components/tenant-overview-tab"
import { TenantBillingTab } from "./components/tenant-billing-tab"
import { TenantSettingsTab } from "./components/tenant-settings-tab"
import { TenantAssistantTab } from "./components/tenant-assistant-tab"
import { AuditTab, NetworkTab, type NetworkView } from "./components/tenant-data-tabs"
import { StaffTab } from "./components/tenant-staff-tab"
import { DeleteTenantDialog } from "./components/delete-tenant-dialog"

const TABS = [
  { id: "overview", label: "Overview", icon: Building2 },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "network", label: "Network", icon: Network },
  { id: "staff", label: "Staff", icon: Users },
  { id: "audit", label: "Audit log", icon: ScrollText },
  { id: "assistant", label: "Assistant", icon: Sparkles },
  { id: "settings", label: "Settings", icon: Settings2 },
] as const
type TabId = (typeof TABS)[number]["id"]
const NETWORK_VIEWS: NetworkView[] = ["routers", "pppoe", "hotspot", "equipment"]
const isTab = (v: string | null): v is TabId => TABS.some((t) => t.id === v)

const HEALTH: Record<TenantInsights["tenant"]["health"], [string, Tone]> = {
  healthy: ["Healthy", "good"],
  watch: ["Needs watching", "warn"],
  at_risk: ["At risk", "bad"],
}

function expiryFact(t: Tenant): { value: string; note: string; tone: Tone } {
  const d = t.days_left
  const date = t.subscription_expiry ? fdate(t.subscription_expiry) : null
  if (!date && d == null) return { value: "Not set", note: "No expiry on record", tone: "neutral" }
  if (d == null) return { value: date!, note: "Expiry date", tone: "neutral" }
  if (d < 0) return { value: date ?? "Expired", note: `Expired ${Math.abs(d)} day${Math.abs(d) === 1 ? "" : "s"} ago`, tone: "bad" }
  if (d === 0) return { value: date ?? "Today", note: "Expires today", tone: "bad" }
  if (d <= 7) return { value: date ?? `${d} days`, note: `${d} day${d === 1 ? "" : "s"} left`, tone: "warn" }
  return { value: date ?? `${d} days`, note: `${d} days left`, tone: "good" }
}

function Fact({ icon: Icon, label, value, note, tone = "neutral" }: {
  icon: typeof Wallet; label: string; value: React.ReactNode; note?: React.ReactNode; tone?: Tone
}) {
  const noteCls: Record<Tone, string> = {
    good: "text-emerald-300", warn: "text-amber-300", bad: "text-red-300", info: "text-sky-300", accent: "text-violet-300", neutral: "text-slate-400",
  }
  return (
    <div className="flex min-w-0 items-start gap-3 p-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-800 text-slate-300"><Icon className="h-4 w-4" aria-hidden /></span>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">{value}</p>
        {note && <p className={cx("truncate text-xs", noteCls[tone])}>{note}</p>}
      </div>
    </div>
  )
}

function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-5" aria-busy="true" aria-label="Loading tenant">
      <Bone className="h-4 w-28" />
      <div className="flex items-center gap-4">
        <Bone className="h-16 w-16 rounded-2xl" />
        <div className="space-y-2"><Bone className="h-7 w-64" /><Bone className="h-4 w-80" /></div>
      </div>
      <Bone className="h-20 rounded-2xl" />
      <Bone className="h-11 w-full max-w-2xl rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Bone key={i} className="h-32 rounded-2xl" />)}</div>
      <Bone className="h-80 rounded-2xl" />
    </div>
  )
}

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [stats, setStats] = useState<TenantStats | null>(null)
  const [ins, setIns] = useState<TenantInsights | null>(null)
  const [insErr, setInsErr] = useState("")
  const [loadErr, setLoadErr] = useState("")
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [suspending, setSuspending] = useState(false)
  const [impersonating, setImpersonating] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [tab, setTabState] = useState<TabId>("overview")
  const [netView, setNetView] = useState<NetworkView>("routers")
  const tabListRef = useRef<HTMLDivElement>(null)

  // On narrow screens the tab bar scrolls sideways: keep the active tab visible.
  useEffect(() => {
    const list = tabListRef.current
    const el = list?.querySelector<HTMLElement>('[data-state="active"]')
    if (el && list && list.scrollWidth > list.clientWidth) {
      const offset = el.getBoundingClientRect().left - list.getBoundingClientRect().left
      list.scrollTo({ left: list.scrollLeft + offset - (list.clientWidth - el.offsetWidth) / 2, behavior: "smooth" })
    }
  }, [tab, loading])

  // Restore the tab from the URL once, then keep the URL in step.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const t = q.get("tab")
    const v = q.get("view") as NetworkView | null
    if (isTab(t)) setTabState(t)
    if (v && NETWORK_VIEWS.includes(v)) setNetView(v)
  }, [])
  const syncUrl = (t: TabId, v: NetworkView) => {
    const q = new URLSearchParams(window.location.search)
    if (t === "overview") q.delete("tab"); else q.set("tab", t)
    if (t === "network") q.set("view", v); else q.delete("view")
    const s = q.toString()
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${s ? `?${s}` : ""}`)
  }
  const go = (t: string, v?: NetworkView) => {
    if (!isTab(t)) return
    const view = v ?? netView
    setTabState(t)
    if (v) setNetView(v)
    syncUrl(t, view)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const load = useCallback(async (refresh = false, announce = false) => {
    if (refresh) setRefreshing(true); else setLoading(true)
    const [t, s, i] = await Promise.allSettled([
      superadminApi.getTenant(id),
      superadminApi.getTenantStats(id),
      superadminApi.getTenantInsights(id, refresh),
    ])
    if (t.status === "fulfilled") { setTenant(t.value); setLoadErr("") }
    else {
      const msg = t.reason instanceof Error && t.reason.message ? t.reason.message : "Could not load this tenant."
      setLoadErr(msg)
      if (refresh) toast.error(msg)
    }
    if (s.status === "fulfilled") setStats(s.value)
    if (i.status === "fulfilled") { setIns(i.value); setInsErr("") }
    else setInsErr(i.reason instanceof Error && i.reason.message ? i.reason.message : "Insights unavailable.")
    setLoading(false); setRefreshing(false)
    if (announce && t.status === "fulfilled") toast.success("Tenant data refreshed")
  }, [id])

  useEffect(() => { void load() }, [load])

  const toggleSuspend = async (suspend: boolean) => {
    if (!tenant) return
    setSuspending(true)
    try {
      const updated = suspend ? await superadminApi.suspendTenant(id) : await superadminApi.activateTenant(id)
      setTenant((c) => (c ? { ...c, ...updated } : updated))
      toast.success(suspend ? `${tenant.company_name} suspended` : `${tenant.company_name} reactivated`)
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "That did not work. Please try again.")
    } finally {
      setSuspending(false)
    }
  }

  const impersonate = async () => {
    setImpersonating(true)
    try {
      const r = await superadminApi.impersonateTenant(id)
      try {
        const host = new URL(r.panel_url).hostname
        localStorage.setItem(`adminToken:${host}`, r.access)
        localStorage.setItem(`adminRefreshToken:${host}`, r.refresh)
      } catch {
        localStorage.setItem("adminToken", r.access); localStorage.setItem("adminRefreshToken", r.refresh)
      }
      window.open(r.panel_url, "_blank", "noopener")
      toast.success(`Opened ${r.tenant.company_name}'s dashboard in a new tab`)
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Could not open the tenant's dashboard")
    } finally {
      setImpersonating(false)
    }
  }

  if (loading) return <PageSkeleton />

  if (!tenant) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70">
          <EmptyState
            icon={AlertTriangle}
            title="This tenant could not be loaded"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="ghost" className="text-slate-300 hover:bg-slate-800 hover:text-white">
                  <Link href="/superadmin/tenants"><ArrowLeft className="mr-1.5 h-4 w-4" />All tenants</Link>
                </Button>
                <Button onClick={() => load()} className="bg-violet-600 text-white hover:bg-violet-500"><RefreshCw className="mr-1.5 h-4 w-4" />Try again</Button>
              </div>
            }
          >
            {loadErr || "It may have been deleted, or the server did not respond."}
          </EmptyState>
        </div>
      </div>
    )
  }

  const initials = tenant.company_name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase()
  const health = ins ? HEALTH[ins.tenant.health] : null
  const site = `${tenant.subdomain}.netily.co.ke`
  const suspended = tenant.status === "suspended"
  const exp = expiryFact(tenant)
  const active = ins?.tenant.active_subscribers ?? stats?.customers_active ?? 0
  const limit = ins?.subscription.max_subscribers || tenant.max_customers
  const plan = (ins?.subscription.exists && ins.subscription.plan_name) || tenant.subscription_plan || "No plan"

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5">
      {/* ───── Identity ───── */}
      <header className="space-y-4">
        <Link href="/superadmin/tenants" className={cx("inline-flex items-center gap-1.5 rounded-md text-sm text-slate-400 hover:text-white", focusRing)}>
          <ArrowLeft className="h-4 w-4" aria-hidden />All tenants
        </Link>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {tenant.company_logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tenant.company_logo} alt="" className="h-16 w-16 shrink-0 rounded-2xl border border-slate-800 bg-white object-contain p-1.5" />
            ) : (
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-violet-700 text-xl font-semibold text-white shadow-lg shadow-violet-950/40" aria-hidden>
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-3xl">{tenant.company_name}</h1>
                <Pill tone={statusTone(tenant.status)} dot>{tenant.tenant_status_display || titleCase(tenant.status)}</Pill>
                {health && <Pill tone={health[1]}>{health[0]}</Pill>}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                {ins?.tenant.code && <span className="font-[ui-monospace,SFMono-Regular,Menlo,Consolas,monospace] text-xs text-slate-500">{ins.tenant.code}</span>}
                <span>Joined {fdate(ins?.tenant.joined_at || tenant.created_at)}</span>
                {ins?.tenant.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{ins.tenant.location}</span>}
                <a href={`https://${site}`} target="_blank" rel="noreferrer" className={cx("flex items-center gap-1 rounded text-violet-300 hover:text-violet-200", focusRing)}>
                  <Globe className="h-3.5 w-3.5" aria-hidden />{ins?.tenant.website || site}<ExternalLink className="h-3 w-3" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => load(true, true)} disabled={refreshing} aria-label="Refresh tenant data" title="Refresh"
              className="h-9 w-9 text-slate-300 hover:bg-slate-800 hover:text-white">
              <RefreshCw className={cx("h-4 w-4", refreshing && "animate-spin")} />
            </Button>
            <Button asChild variant="outline" size="sm" className="h-9 border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white">
              <Link href={`/superadmin/wrapped/${id}`}><Gift className="mr-1.5 h-4 w-4" aria-hidden />Wrapped</Link>
            </Button>
            <Button size="sm" onClick={impersonate} disabled={impersonating} className="h-9 bg-violet-600 text-white hover:bg-violet-500">
              {impersonating ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden /> : <LogIn className="mr-1.5 h-4 w-4" aria-hidden />}
              Open their dashboard
            </Button>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white" aria-label="More actions">
                  <MoreHorizontal className="h-4 w-4 sm:mr-1" aria-hidden /><span className="hidden sm:inline">More</span><ChevronDown className="ml-1 hidden h-3.5 w-3.5 sm:block" aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={6} className="w-56">
                <DropdownMenuItem onSelect={() => window.open(`https://${site}/admin`, "_blank", "noopener")}>
                  <ExternalLink className="mr-2 h-4 w-4" />Open sign-in page
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => go("billing")}>
                  <CreditCard className="mr-2 h-4 w-4" />Billing details
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => go("settings")}>
                  <Settings2 className="mr-2 h-4 w-4" />Plan and limits
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => toggleSuspend(!suspended)} disabled={suspending}
                  className={suspended ? "text-emerald-400 focus:text-emerald-300" : "text-amber-400 focus:text-amber-300"}>
                  {suspended ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}{suspended ? "Reactivate" : "Suspend"}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="text-red-400 focus:text-red-300">
                  <Trash2 className="mr-2 h-4 w-4" />Delete permanently
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* At a glance */}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-800 bg-slate-800 xl:grid-cols-4 [&>*]:bg-slate-900">
          <Fact icon={CreditCard} label="Netily plan" value={plan}
            note={ins?.subscription.exists ? titleCase(ins.subscription.status) : titleCase(tenant.subscription_status_display || tenant.subscription_status || "")}
            tone={ins?.subscription.exists ? statusTone(ins.subscription.status) : "neutral"} />
          <Fact icon={CalendarClock} label="Subscription ends" value={exp.value} note={exp.note} tone={exp.tone} />
          <Fact icon={Users} label="Active subscribers" value={`${num(active)}${limit ? ` of ${num(limit)}` : ""}`}
            note={limit ? `${Math.min(100, Math.round((active / limit) * 100))}% of plan limit` : undefined}
            tone={limit && active / limit >= 0.9 ? "warn" : "neutral"} />
          <Fact icon={Wallet} label="Rate" value={`KSh ${num(Number(tenant.monthly_rate))}`} note={`Billed ${(tenant.billing_cycle || "monthly").toLowerCase()}`} />
        </div>
      </header>

      {/* ───── Tabs ───── */}
      <Tabs value={tab} onValueChange={(v) => go(v)}>
        <TabsList ref={tabListRef} className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70 p-1 [scrollbar-width:none] sm:w-fit">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="shrink-0 gap-1.5 rounded-lg border-0 px-3 py-1.5 text-slate-400 hover:text-slate-200 data-[state=active]:bg-violet-600 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-violet-950/40 dark:data-[state=active]:bg-violet-600 dark:data-[state=active]:text-white"
            >
              <t.icon className="h-4 w-4" aria-hidden />{t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-5">
          <TenantOverviewTab tenant={tenant} stats={stats} ins={ins} insErr={insErr} refreshing={refreshing} onRetry={() => load(true)} onGo={go} />
        </TabsContent>
        <TabsContent value="billing" className="mt-5"><TenantBillingTab tenant={tenant} /></TabsContent>
        <TabsContent value="network" className="mt-5">
          <NetworkTab
            tenantId={id}
            view={netView}
            onView={(v) => { setNetView(v); syncUrl("network", v) }}
            counts={{ routers: stats?.routers, pppoe: stats?.pppoe_users, hotspot: stats?.hotspot_users, equipment: stats?.equipment_items }}
          />
        </TabsContent>
        <TabsContent value="staff" className="mt-5"><StaffTab tenantId={id} /></TabsContent>
        <TabsContent value="audit" className="mt-5"><AuditTab tenantId={id} /></TabsContent>
        <TabsContent value="assistant" className="mt-5">
          <TenantAssistantTab tenantId={tenant.id} />
        </TabsContent>

        <TabsContent value="settings" className="mt-5">
          <TenantSettingsTab
            tenant={tenant}
            onSaved={() => load(true)}
            onToggleSuspend={toggleSuspend}
            onDelete={() => setConfirmDelete(true)}
            suspending={suspending}
          />
        </TabsContent>
      </Tabs>

      <DeleteTenantDialog tenant={tenant} open={confirmDelete} onOpenChange={setConfirmDelete} />
    </div>
  )
}
