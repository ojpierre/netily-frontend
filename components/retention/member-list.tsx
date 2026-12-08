"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { motion } from "framer-motion"
import { toast } from "sonner"
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Gift,
  ListPlus,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Search,
  UserRound,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { downloadCsv, fmtOffset, kes, kesShort, membersToCsv, monthlyHeader } from "@/lib/retention/format"
import type { Member, RetentionConfig, SegmentDef, SortKey } from "@/lib/retention/types"
import { ExpiryPill, KindBadge, MemberAvatar, ScorePill, TagChip } from "./parts"

export type BulkAction = "gift" | "message" | "chase"

interface Props {
  loading?: boolean
  config: RetentionConfig
  segment: SegmentDef
  members: Member[]
  chaseIds: Set<string>
  onOpen: (m: Member) => void
  onAction: (action: BulkAction, members: Member[]) => void
}

const SORTS: { id: SortKey; label: string }[] = [
  { id: "expiry", label: "Expiry date" },
  { id: "value", label: "Monthly value" },
  { id: "ltv", label: "Lifetime value" },
  { id: "score", label: "Score" },
  { id: "usage", label: "Usage" },
  { id: "renewals", label: "Paid renewals" },
  { id: "name", label: "Name A-Z" },
]

const PAGE = 20

export function MemberList({ loading, config, segment, members, chaseIds, onOpen, onAction }: Props) {
  const [q, setQ] = useState("")
  const [sort, setSort] = useState<SortKey>(segment.defaultSort)
  const [kind, setKind] = useState("all")
  const [plan, setPlan] = useState("all")
  const [town, setTown] = useState("all")
  const [bucket, setBucket] = useState("all")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [limit, setLimit] = useState(PAGE)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  const kinds = useMemo(() => Array.from(new Set(members.map((m) => m.kind))).sort(), [members])
  const planNames = useMemo(() => Array.from(new Set(members.map((m) => m.planName))).sort(), [members])
  const towns = useMemo(() => Array.from(new Set(members.map((m) => m.town))).sort(), [members])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const b = segment.buckets?.find((x) => x.id === bucket)
    const rows = members.filter((m) => {
      if (kind !== "all" && m.kind !== kind) return false
      if (plan !== "all" && m.planName !== plan) return false
      if (town !== "all" && m.town !== town) return false
      if (b && !b.test(m)) return false
      if (needle && !`${m.name} ${m.contact ?? ""} ${m.phone} ${m.town} ${m.planName}`.toLowerCase().includes(needle)) return false
      return true
    })
    const score = (m: Member) => (segment.scoreKind === "risk" ? m.churnRisk : m.loyalty)
    return rows.sort((a, c) => {
      switch (sort) {
        case "value": return c.monthlyValue - a.monthlyValue
        case "ltv": return c.lifetimeValue - a.lifetimeValue
        case "expiry": return a.expiryDays - c.expiryDays
        case "score": return score(c) - score(a)
        case "usage": return c.stat - a.stat
        case "renewals": return (c.renewalsCount ?? 0) - (a.renewalsCount ?? 0) || c.lifetimeValue - a.lifetimeValue
        case "name": return a.name.localeCompare(c.name)
      }
    })
  }, [members, q, kind, plan, town, bucket, sort, segment])

  const visible = filtered.slice(0, limit)

  useEffect(() => {
    const target = loadMoreRef.current
    if (!target || visible.length >= filtered.length) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) setLimit((current) => Math.min(current + PAGE, filtered.length))
    }, { rootMargin: "160px 0px", threshold: 0.1 })
    observer.observe(target)
    return () => observer.disconnect()
  }, [filtered.length, visible.length])
  const selectedMembers = members.filter((m) => selected.has(m.id))
  const allVisibleSelected = visible.length > 0 && visible.every((m) => selected.has(m.id))
  const someSelected = visible.some((m) => selected.has(m.id))
  const hasFilters = q || kind !== "all" || plan !== "all" || town !== "all" || bucket !== "all"

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (allVisibleSelected) visible.forEach((m) => next.delete(m.id))
      else visible.forEach((m) => next.add(m.id))
      return next
    })
  const clearFilters = () => {
    setQ("")
    setKind("all")
    setPlan("all")
    setTown("all")
    setBucket("all")
  }

  const exportCsv = (rows: Member[]) => {
    downloadCsv(`${segment.id}-${config.entityPlural}.csv`, membersToCsv(rows, config))
    toast.success(`Exported ${rows.length} ${rows.length === 1 ? config.entitySingular : config.entityPlural} to CSV`)
  }

  const primaryValue = (m: Member) => (segment.valueBasis === "monthly" ? m.monthlyValue : m.lifetimeValue)
  const secondaryValue = (m: Member) => (segment.valueBasis === "monthly" ? m.lifetimeValue : m.monthlyValue)

  const rowMenu = (m: Member) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${m.name}`} onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => onOpen(m)}>
          <UserRound className="size-4" /> View profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAction("message", [m])}>
          <MessageSquare className="size-4" /> Send message
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAction("gift", [m])}>
          <Gift className="size-4" /> Send a gift
        </DropdownMenuItem>
        <DropdownMenuItem disabled={chaseIds.has(m.id)} onSelect={() => onAction("chase", [m])}>
          <ListPlus className="size-4" /> {chaseIds.has(m.id) ? `On ${config.chaseTitle.toLowerCase()}` : `Add to ${config.chaseTitle.toLowerCase()}`}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={`tel:${m.phone.replace(/\s/g, "")}`}>
            <Phone className="size-4" /> Call {m.phone}
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const statLine = (m: Member) => (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {m.stat.toLocaleString("en-KE")} {config.statUnit || config.statLabel.toLowerCase()}
      {m.statTrendPct !== 0 && (
        <span
          className={cn(
            "inline-flex items-center font-medium",
            m.statTrendPct > 0 ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300",
          )}
        >
          {m.statTrendPct > 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
          {Math.abs(m.statTrendPct)}%
        </span>
      )}
    </span>
  )

  return (
    <div className="@container min-w-0 space-y-3">
      {/* Toolbar */}
      <div className="space-y-2">
        <div className="flex flex-col gap-2 @2xl:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={q}
              onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }}
              placeholder={`Search ${config.entityPlural} by name, phone or ${config.locationLabel.toLowerCase()}`}
              aria-label={`Search ${config.entityPlural}`}
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="w-full @2xl:w-56" aria-label="Sort by">
              <span className="text-muted-foreground">Sort:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <FilterSelect label={config.kindLabel} value={kind} onChange={setKind} options={kinds} />
          <FilterSelect label={config.planLabel} value={plan} onChange={setPlan} options={planNames} />
          <FilterSelect label={config.locationLabel} value={town} onChange={setTown} options={towns} />
        </div>
        {segment.buckets && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Days since expiry">
            <span className="text-xs font-medium text-muted-foreground">Days lapsed</span>
            {[{ id: "all", label: "All" }, ...segment.buckets].map((b) => {
              const n = b.id === "all" ? members.length : members.filter(segment.buckets!.find((x) => x.id === b.id)!.test).length
              const on = bucket === b.id
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => { setBucket(b.id); setLimit(PAGE) }}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent",
                  )}
                >
                  {b.label}
                  <span className={cn("tabular-nums", on ? "opacity-80" : "text-muted-foreground")}>{n}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading list">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Search className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-semibold text-foreground">
              {members.length === 0 ? `No ${config.entityPlural} in this segment` : `No ${config.entityPlural} match your filters`}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {members.length === 0 ? "Nice work. Check back tomorrow." : "Try a different search or clear the filters."}
            </p>
          </div>
          {hasFilters && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing {visible.length} of {filtered.length} {config.entityPlural}
            </span>
            <button
              type="button"
              onClick={() => exportCsv(filtered)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-medium hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Download className="size-3.5" aria-hidden /> Export list
            </button>
          </div>

          {/* Table (wide containers) */}
          <div className="hidden overflow-hidden rounded-xl border border-border/70 bg-card shadow-sm @3xl:block">
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">{segment.label} {config.entityPlural}</caption>
              <colgroup>
                <col className="w-10" />
                <col className="w-[28%]" />
                <col className="w-[16%]" />
                <col className="w-[13%]" />
                <col className="w-[11%]" />
                <col className="w-[16%]" />
                <col className="w-[13%]" />
                <col className="w-11" />
              </colgroup>
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs font-medium text-muted-foreground">
                  <th className="py-2.5 pl-3">
                    <Checkbox
                      checked={allVisibleSelected ? true : someSelected ? "indeterminate" : false}
                      onCheckedChange={toggleAll}
                      aria-label="Select all shown"
                    />
                  </th>
                  <th className="px-2 py-2.5">{config.entitySingular[0].toUpperCase() + config.entitySingular.slice(1)}</th>
                  <th className="px-2 py-2.5">{config.planLabel}</th>
                  <th className="px-2 py-2.5">{segment.valueBasis === "monthly" ? monthlyHeader(config) : config.valueLabel}</th>
                  <th className="whitespace-nowrap px-2 py-2.5">Last paid</th>
                  <th className="px-2 py-2.5">Expiry</th>
                  <th className="px-2 py-2.5">{segment.id === "top" ? "Paid renewals" : segment.scoreKind === "risk" ? config.scoreNames.risk : config.scoreNames.loyalty}</th>
                  <th className="py-2.5 pr-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((m) => (
                  <motion.tr
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => onOpen(m)}
                    className={cn(
                      "cursor-pointer border-b border-border/60 transition-colors last:border-0 hover:bg-accent/50",
                      selected.has(m.id) && "bg-primary/5",
                    )}
                  >
                    <td className="py-3 pl-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.has(m.id)} onCheckedChange={() => toggle(m.id)} aria-label={`Select ${m.name}`} />
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <MemberAvatar name={m.name} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onOpen(m) }}
                            className="block max-w-full truncate rounded text-left font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {m.name}
                          </button>
                          <p className="truncate text-xs text-muted-foreground">
                            {m.contact ? `${m.contact} · ` : ""}{m.phone} · {m.town}
                          </p>
                          {m.tags.length > 0 && (
                            <div className="mt-1 flex gap-1 overflow-hidden">
                              {m.tags.map((t) => <TagChip key={t}>{t}</TagChip>)}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <p className="truncate font-medium text-foreground">{m.planName}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <KindBadge kind={m.kind} />
                      </div>
                      <div className="mt-1">{statLine(m)}</div>
                    </td>
                    <td className="px-2 py-3">
                      <p className="font-semibold tabular-nums text-foreground">{kes(primaryValue(m))}</p>
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {segment.valueBasis === "monthly" ? "LTV " : `${config.monthlyLabel} `}{kesShort(secondaryValue(m))}
                      </p>
                    </td>
                    <td className="px-2 py-3">
                      {m.lastPaymentDaysAgo === null ? (
                        <span className="text-muted-foreground">No payment yet</span>
                      ) : (
                        <>
                          <p className="tabular-nums text-foreground">{fmtOffset(-m.lastPaymentDaysAgo)}</p>
                          <p className="text-xs tabular-nums text-muted-foreground">{kes(m.lastPaymentAmount)}</p>
                        </>
                      )}
                    </td>
                    <td className="px-2 py-3">
                      <ExpiryPill m={m} />
                      <p className="mt-1 text-xs tabular-nums text-muted-foreground">{fmtOffset(m.expiryDays)}</p>
                    </td>
                    <td className="px-2 py-3">
                      {segment.id === "top" ? <span className="font-semibold tabular-nums">{m.renewalsCount ?? 0}</span> : <ScorePill m={m} kind={segment.scoreKind} names={config.scoreNames} />}
                      {chaseIds.has(m.id) && <p className="mt-1 text-xs font-medium text-violet-700 dark:text-violet-300">On {config.chaseTitle.toLowerCase()}</p>}
                    </td>
                    <td className="py-3 pr-2" onClick={(e) => e.stopPropagation()}>
                      {rowMenu(m)}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards (narrow containers) */}
          <ul className="space-y-2 @3xl:hidden">
            {visible.map((m) => (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16 }}
                className={cn(
                  "rounded-xl border border-border/70 bg-card p-3 shadow-sm",
                  selected.has(m.id) && "border-primary/50 bg-primary/5",
                )}
              >
                <div className="flex items-start gap-3">
                  <Checkbox className="mt-3" checked={selected.has(m.id)} onCheckedChange={() => toggle(m.id)} aria-label={`Select ${m.name}`} />
                  <button type="button" onClick={() => onOpen(m)} className="flex min-w-0 flex-1 items-start gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <MemberAvatar name={m.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-foreground">{m.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{m.contact ? `${m.contact} · ` : ""}{m.phone}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <KindBadge kind={m.kind} />
                        <ExpiryPill m={m} />
                      </span>
                    </span>
                  </button>
                  {rowMenu(m)}
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border/60 pt-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="text-muted-foreground">{config.planLabel}</p>
                    <p className="truncate font-medium text-foreground">{m.planName}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-muted-foreground">{segment.valueBasis === "monthly" ? monthlyHeader(config) : config.valueLabel}</p>
                    <p className="font-semibold tabular-nums text-foreground">{kes(primaryValue(m))}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-muted-foreground">Last payment</p>
                    <p className="tabular-nums text-foreground">{m.lastPaymentDaysAgo === null ? "None yet" : fmtOffset(-m.lastPaymentDaysAgo)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-muted-foreground">{segment.id === "top" ? "Paid renewals" : segment.scoreKind === "risk" ? config.scoreNames.risk : config.scoreNames.loyalty}</p>
                    {segment.id === "top" ? <p className="font-semibold tabular-nums text-foreground">{m.renewalsCount ?? 0}</p> : <ScorePill m={m} kind={segment.scoreKind} names={config.scoreNames} />}
                  </div>
                </div>
                {m.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.tags.map((t) => <TagChip key={t}>{t}</TagChip>)}
                  </div>
                )}
              </motion.li>
            ))}
          </ul>

          {filtered.length > visible.length && (
            <div ref={loadMoreRef} className="flex justify-center pt-1">
              <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                Show {Math.min(PAGE, filtered.length - visible.length)} more
              </Button>
            </div>
          )}
        </>
      )}

      {/* Sticky bulk bar */}
      {selected.size > 0 && (
        <>
        <div className="h-20" aria-hidden />
        {createPortal(
        <div className="pointer-events-none fixed inset-x-3 bottom-20 z-30 flex justify-center lg:bottom-5 lg:left-[19rem] lg:right-6">
          <div className="pointer-events-auto w-full max-w-[44rem]">
          <div
            role="region"
            aria-label="Bulk actions"
            className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-border bg-popover/95 p-2 pl-3 shadow-xl backdrop-blur sm:gap-2 sm:pl-4"
          >
            <span className="mr-auto text-sm font-semibold text-foreground" aria-live="polite">
              {selected.size}<span className="hidden sm:inline"> selected</span><span className="sr-only sm:hidden"> selected</span>
            </span>
            <Button size="sm" onClick={() => onAction("message", selectedMembers)}>
              <MessageSquare className="hidden size-4 sm:block" /> {config.channels.length > 1 ? "Message" : <><span className="sm:hidden">SMS</span><span className="hidden sm:inline">Send SMS</span></>}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => onAction("gift", selectedMembers)}>
              <Gift className="size-4" /> Gift
            </Button>
            <Button size="sm" variant="secondary" onClick={() => onAction("chase", selectedMembers)}>
              <ListPlus className="size-4" /> <span className="hidden sm:inline">Add to {config.chaseTitle.toLowerCase()}</span><span className="sm:hidden">Chase</span>
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportCsv(selectedMembers)}>
              <Download className="hidden size-4 sm:block" /> <span className="hidden sm:inline">Export CSV</span><span className="sm:hidden">CSV</span>
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Clear selection" onClick={() => setSelected(new Set())}>
              <X className="size-4" />
            </Button>
          </div>
          </div>
        </div>,
        document.body)}
        </>
      )}
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full min-w-0" aria-label={`Filter by ${label.toLowerCase()}`}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {label.toLowerCase()}s</SelectItem>
        {options.filter((o) => o.trim().length > 0).map((o) => (
          <SelectItem key={o} value={o}>{o}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
