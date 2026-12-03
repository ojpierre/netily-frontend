"use client"

/*
 * Recent activity on the tenant dashboard.
 *
 * The audit log stores rows like "update · Router · 42". This feed turns each
 * row into a sentence a person would say ("Jane updated a router"), groups
 * them by day on a timeline, marks the kind of change with a small badge on
 * the actor's avatar, and links to the record when the viewer can open it.
 * Raw IDs are never shown as names.
 */

import Link from "next/link"
import { useMemo, useState, type ComponentType } from "react"
import {
  Activity,
  ArrowRight,
  Building2,
  CreditCard,
  Download,
  Eye,
  FileText,
  History,
  LifeBuoy,
  LogIn,
  LogOut,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Router,
  Settings,
  ShieldCheck,
  Ticket,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wifi,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface ActivityFeedItem {
  id: number | string
  user_email?: string
  user_full_name?: string | null
  user_role?: string | null
  actor_type?: string
  action: string
  action_display?: string
  model_name: string
  object_repr?: string | null
  object_id?: string | number | null
  timestamp: string
}

type Filter = "all" | "changes" | "access"

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "changes", label: "Changes" },
  { id: "access", label: "Sign-ins" },
]

const ACCESS_ACTIONS = new Set(["login", "logout"])
const CHANGE_ACTIONS = new Set(["create", "update", "delete", "import"])

// ── Action: verb, badge icon and colour ─────────────────────────────────────

const ACTIONS: Record<string, { verb: string; icon: ComponentType<{ className?: string }>; color: string }> = {
  create: { verb: "created", icon: Plus, color: "var(--success, #16a34a)" },
  update: { verb: "updated", icon: Pencil, color: "var(--primary)" },
  delete: { verb: "deleted", icon: Trash2, color: "var(--destructive)" },
  login: { verb: "signed in", icon: LogIn, color: "var(--chart-2)" },
  logout: { verb: "signed out", icon: LogOut, color: "var(--muted-foreground)" },
  view: { verb: "viewed", icon: Eye, color: "var(--muted-foreground)" },
  export: { verb: "exported", icon: Download, color: "var(--chart-3)" },
  import: { verb: "imported", icon: Upload, color: "var(--chart-3)" },
}

const actionMeta = (action: string) =>
  ACTIONS[(action || "").toLowerCase()] ?? { verb: (action || "changed").toLowerCase(), icon: Activity, color: "var(--muted-foreground)" }

// ── Record type: icon and where it lives ────────────────────────────────────

const MODELS: { match: RegExp; icon: ComponentType<{ className?: string }>; list?: string; detail?: (id: string) => string }[] = [
  { match: /^router/i, icon: Router, list: "/admin/routers", detail: (id) => `/admin/routers/${id}` },
  { match: /^lead/i, icon: UserPlus, list: "/admin/leads", detail: (id) => `/admin/leads/${id}` },
  { match: /^(user|customer|staff)/i, icon: Users, list: "/admin/users" },
  { match: /^payment method/i, icon: CreditCard, list: "/admin/payment-methods" },
  { match: /^payment/i, icon: CreditCard, list: "/admin/payments" },
  { match: /^invoice/i, icon: FileText, list: "/admin/invoices" },
  { match: /^receipt/i, icon: Receipt, list: "/admin/receipts" },
  { match: /^voucher/i, icon: Ticket, list: "/admin/vouchers" },
  { match: /^ticket/i, icon: LifeBuoy, list: "/admin/tickets" },
  { match: /^(hotspot|captive)/i, icon: Wifi, list: "/admin/hotspot" },
  { match: /plan/i, icon: Package, list: "/admin/plans" },
  { match: /^sms/i, icon: MessageSquare, list: "/admin/sms" },
  { match: /access policy|role/i, icon: ShieldCheck },
  { match: /^settings?/i, icon: Settings, list: "/admin/settings" },
  { match: /^(company|tenant)/i, icon: Building2 },
]

const modelMeta = (model: string) => MODELS.find((m) => m.match.test(model || "")) ?? { icon: Activity }

const RAW_ID = /^(\d+|[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})$/i

/** "Router" -> "router", but keep acronyms like "SMS" and "RADIUS". */
function noun(model: string) {
  const clean = (model || "record").trim()
  return clean
    .split(/\s+/)
    .map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase()))
    .join(" ")
}

const article = (word: string) => (/^[aeiou]/i.test(word) && !/^(user|uni|eu)/i.test(word) ? "an" : "a")

function describe(item: ActivityFeedItem) {
  const { verb } = actionMeta(item.action)
  if (ACCESS_ACTIONS.has((item.action || "").toLowerCase())) return { verb, target: "" }
  const n = noun(item.model_name)
  const repr = (item.object_repr || "").trim()
  const named = repr && !RAW_ID.test(repr) && repr !== String(item.object_id ?? "") && repr.toLowerCase() !== n
  return { verb, target: named ? `${n} “${repr}”` : `${article(n)} ${n}` }
}

function actorName(item: ActivityFeedItem) {
  return item.user_full_name?.trim() || item.user_email || "System"
}

function initials(name: string) {
  if (name === "System") return "S"
  const source = name.includes("@") ? name.split("@")[0].replace(/[._-]+/g, " ") : name
  const parts = source.split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? "")).toUpperCase() || "?"
}

const AVATAR_COLORS = ["var(--primary)", "var(--chart-2)", "var(--success, #16a34a)", "var(--chart-5)", "var(--chart-3)"]

function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

function roleLabel(role?: string | null) {
  if (!role) return ""
  return role.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

// ── Time ────────────────────────────────────────────────────────────────────

function timeAgo(iso: string, now: number) {
  const mins = Math.floor((now - new Date(iso).getTime()) / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return new Date(iso).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" })
}

const fullTime = (iso: string) =>
  new Date(iso).toLocaleString("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

function dayLabel(iso: string, now: Date) {
  const d = new Date(iso)
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(now) - start(d)) / 86_400_000)
  if (diff === 0) return "Today"
  if (diff === 1) return "Yesterday"
  return d.toLocaleDateString("en-KE", { weekday: "long", day: "numeric", month: "short" })
}

// ── Component ───────────────────────────────────────────────────────────────

export function DashboardActivityFeed({
  items,
  loading,
  error,
  onRetry,
  canOpen,
  viewAllHref,
  className,
}: {
  items: ActivityFeedItem[]
  loading?: boolean
  error?: boolean
  onRetry?: () => void
  canOpen: (href: string) => boolean
  viewAllHref?: string | null
  className?: string
}) {
  const [filter, setFilter] = useState<Filter>("all")
  const now = new Date()

  const counts = useMemo(() => {
    const a = (x: ActivityFeedItem) => (x.action || "").toLowerCase()
    return {
      all: items.length,
      changes: items.filter((x) => CHANGE_ACTIONS.has(a(x))).length,
      access: items.filter((x) => ACCESS_ACTIONS.has(a(x))).length,
    }
  }, [items])

  const groups = useMemo(() => {
    const a = (x: ActivityFeedItem) => (x.action || "").toLowerCase()
    const visible = items.filter((x) =>
      filter === "all" ? true : filter === "changes" ? CHANGE_ACTIONS.has(a(x)) : ACCESS_ACTIONS.has(a(x)),
    )
    const out: { label: string; rows: ActivityFeedItem[] }[] = []
    for (const row of visible) {
      const label = dayLabel(row.timestamp, now)
      const last = out[out.length - 1]
      if (last && last.label === label) last.rows.push(row)
      else out.push({ label, rows: [row] })
    }
    return out
    // `now` only changes the day labels, which the items list already refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, filter])

  const latest = items[0]?.timestamp

  return (
    <section
      aria-labelledby="recent-activity-title"
      className={cn("flex flex-col rounded-xl border border-border/70 bg-card p-5 shadow-sm", className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <History className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 id="recent-activity-title" className="text-sm font-semibold tracking-tight text-foreground">
              Recent activity
            </h2>
            <p className="text-xs text-muted-foreground">
              {latest && !loading ? <>What your team changed · last update {timeAgo(latest, now.getTime())}</> : "What your team changed in the system"}
            </p>
          </div>
        </div>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="group inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </header>

      {!loading && !error && items.length > 0 && (
        <div role="group" aria-label="Filter activity" className="mt-4 inline-flex w-fit items-center gap-1 rounded-lg bg-muted p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                filter === f.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
              <span className={cn("tabular-nums", filter === f.id ? "text-muted-foreground" : "text-muted-foreground/70")}>
                {counts[f.id]}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex-1">
        {loading ? (
          <FeedSkeleton />
        ) : error ? (
          <EmptyState
            icon={RefreshCw}
            title="Couldn't load activity"
            body="Check your connection and try again."
            action={onRetry ? { label: "Try again", onClick: onRetry } : undefined}
          />
        ) : items.length === 0 ? (
          <EmptyState icon={History} title="No activity yet" body="Changes your team makes, like new customers, payments and router edits, will show up here." />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={filter === "access" ? LogIn : Pencil}
            title={filter === "access" ? "No sign-ins in this list" : "No changes in this list"}
            body="Try another filter, or open the full log."
          />
        ) : (
          <div className="relative max-h-[360px] overflow-y-auto pr-1 [mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]">
            {groups.map((group) => (
              <div key={group.label} className="pb-3">
                <p className="sticky top-0 z-10 bg-card/95 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground backdrop-blur">
                  {group.label}
                </p>
                <ol className="relative space-y-1 before:absolute before:bottom-4 before:left-[17px] before:top-4 before:w-px before:bg-border">
                  {group.rows.map((item) => (
                    <FeedRow key={item.id} item={item} now={now.getTime()} canOpen={canOpen} />
                  ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function FeedRow({ item, now, canOpen }: { item: ActivityFeedItem; now: number; canOpen: (href: string) => boolean }) {
  const name = actorName(item)
  const action = actionMeta(item.action)
  const model = modelMeta(item.model_name)
  const { verb, target } = describe(item)
  const ActionIcon = action.icon
  const ModelIcon = model.icon
  const isAccess = ACCESS_ACTIONS.has((item.action || "").toLowerCase())
  const isDelete = (item.action || "").toLowerCase() === "delete"

  const id = item.object_id != null ? String(item.object_id) : ""
  let href: string | null = null
  if (!isAccess && !isDelete && "list" in model && model.list && canOpen(model.list)) {
    href = id && "detail" in model && model.detail ? model.detail(id) : model.list
  }

  const body = (
    <>
      <span className="relative z-[1] shrink-0">
        <span
          className="grid h-9 w-9 place-items-center rounded-full text-[11px] font-semibold ring-4 ring-card"
          style={{
            background: `color-mix(in srgb, ${avatarColor(name)} 15%, var(--card))`,
            color: avatarColor(name),
          }}
          aria-hidden
        >
          {initials(name)}
        </span>
        <span
          className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full text-white ring-2 ring-card"
          style={{ background: action.color }}
          aria-hidden
        >
          <ActionIcon className="h-2.5 w-2.5" />
        </span>
      </span>
      <span className="min-w-0 flex-1 pt-0.5">
        <span className="block text-[13px] leading-snug text-muted-foreground">
          <span className="font-semibold text-foreground">{name}</span> {verb}
          {target && <> <span className="text-foreground">{target}</span></>}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
          {!isAccess && (
            <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5">
              <ModelIcon className="h-3 w-3" aria-hidden />
              {item.model_name || "Record"}
            </span>
          )}
          {item.user_role && <span>{roleLabel(item.user_role)}</span>}
          <time dateTime={item.timestamp} title={fullTime(item.timestamp)} className="tabular-nums">
            {timeAgo(item.timestamp, now)}
          </time>
        </span>
      </span>
      {href && (
        <ArrowRight
          aria-hidden
          className="mt-2 h-3.5 w-3.5 shrink-0 text-muted-foreground/0 transition-all group-hover:translate-x-0.5 group-hover:text-muted-foreground"
        />
      )}
    </>
  )

  const rowClass = "group flex items-start gap-3 rounded-lg p-1.5 pr-2 transition-colors"
  return (
    <li>
      {href ? (
        <Link
          href={href}
          className={cn(rowClass, "hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}
        >
          {body}
        </Link>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  )
}

function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: ComponentType<{ className?: string }>
  title: string
  body: string
  action?: { label: string; onClick: () => void }
}) {
  return (
    <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-10 text-center">
      <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 max-w-[18rem] text-xs text-muted-foreground">{body}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          {action.label}
        </button>
      )}
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-3 w-16 bg-muted" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-start gap-3">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full bg-muted" />
          <div className="flex-1 space-y-2 pt-1">
            <Skeleton className="h-3.5 bg-muted" style={{ width: `${82 - i * 9}%` }} />
            <Skeleton className="h-3 w-32 bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}
