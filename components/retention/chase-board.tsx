"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { CalendarClock, ListPlus, MoreHorizontal, NotebookPen, Plus, Send, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { daysUntilIso, fmtIso, kesShort, perMonth, timeAgo } from "@/lib/retention/format"
import type { ChaseItem, ChaseStatus, Member, RetentionConfig, Tone } from "@/lib/retention/types"
import { MemberAvatar, Pill } from "./parts"

const COLUMNS: { id: ChaseStatus; label: string; tone: Tone; hint: string }[] = [
  { id: "todo", label: "To contact", tone: "slate", hint: "Nobody has reached out yet" },
  { id: "contacted", label: "Contacted", tone: "sky", hint: "Waiting for a reply" },
  { id: "promised", label: "Promised", tone: "amber", hint: "They said they will pay or renew" },
  { id: "won", label: "Won", tone: "emerald", hint: "Renewed, upgraded or paid" },
  { id: "lost", label: "Lost", tone: "rose", hint: "Gone or not interested" },
]

interface Props {
  loading?: boolean
  config: RetentionConfig
  items: ChaseItem[]
  members: Member[]
  onMove: (id: string, status: ChaseStatus) => Promise<void>
  onLog: (id: string, text: string) => Promise<void>
  onRemove: (id: string) => Promise<void>
  onAdd: () => void
  onOpen: (m: Member) => void
}

export function ChaseBoard({ loading, config, items, members, onMove, onLog, onRemove, onAdd, onOpen }: Props) {
  const [owner, setOwner] = useState("all")
  const [dragId, setDragId] = useState<string | null>(null)
  const [overCol, setOverCol] = useState<ChaseStatus | null>(null)
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])
  const staff = useMemo(() => new Map(config.staff.map((s) => [s.id, s.name])), [config.staff])

  const shown = items.filter((c) => owner === "all" || c.ownerId === owner)
  const active = shown.filter((c) => c.status !== "won" && c.status !== "lost")
  const overdue = active.filter((c) => daysUntilIso(c.due) < 0).length
  const wonValue = shown.filter((c) => c.status === "won").reduce((s, c) => s + c.value, 0)
  const openValue = active.reduce((s, c) => s + c.value, 0)

  const move = async (id: string, status: ChaseStatus) => {
    const it = items.find((c) => c.id === id)
    if (!it || it.status === status) return
    await onMove(id, status)
    toast.success(`Moved to ${COLUMNS.find((c) => c.id === status)!.label}`)
  }

  if (loading) {
    return (
      <div className="grid gap-3 md:grid-cols-5" aria-busy="true">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-xl" />)}
      </div>
    )
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{config.chaseTitle}</h2>
          <p className="text-sm text-muted-foreground">
            <span className="tabular-nums">{active.length}</span> open worth <span className="tabular-nums">{kesShort(openValue)}</span>
            {overdue > 0 && <> · <span className="font-medium text-rose-700 dark:text-rose-300">{overdue} overdue</span></>}
            {wonValue > 0 && <> · <span className="font-medium text-emerald-700 dark:text-emerald-300">{kesShort(wonValue)} won</span></>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="w-40" aria-label="Filter by owner"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All owners</SelectItem>
              {config.staff.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={onAdd}>
            <Plus className="size-4" /> <span className="hidden min-[420px]:inline">Add {config.entitySingular} to chase</span><span className="min-[420px]:hidden">Add</span>
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><ListPlus className="size-5" aria-hidden /></span>
          <p className="font-semibold text-foreground">Your {config.chaseTitle.toLowerCase()} is empty</p>
          <p className="max-w-sm text-sm text-muted-foreground">Pick {config.entityPlural} from any segment and add them here to follow up and track the result.</p>
          <Button onClick={onAdd}><Plus className="size-4" /> Add {config.entitySingular} to chase</Button>
        </div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="grid w-max min-w-full snap-x auto-cols-[16.5rem] grid-flow-col gap-3 lg:w-full lg:auto-cols-fr">
            {COLUMNS.map((col) => {
              const cards = shown.filter((c) => c.status === col.id)
              const total = cards.reduce((s, c) => s + c.value, 0)
              return (
                <section
                  key={col.id}
                  aria-label={`${col.label}, ${cards.length}`}
                  onDragOver={(e) => { e.preventDefault(); setOverCol(col.id) }}
                  onDragLeave={() => setOverCol((c) => (c === col.id ? null : c))}
                  onDrop={(e) => {
                    e.preventDefault()
                    setOverCol(null)
                    const id = e.dataTransfer.getData("text/plain") || dragId
                    if (id) void move(id, col.id)
                    setDragId(null)
                  }}
                  className={cn(
                    "flex min-w-0 snap-start flex-col rounded-xl border bg-muted/40 p-2 transition-colors",
                    overCol === col.id ? "border-primary bg-primary/5" : "border-border/70",
                  )}
                >
                  <header className="flex items-center justify-between px-1.5 pb-2 pt-1">
                    <div className="flex items-center gap-2">
                      <Pill tone={col.tone}>{col.label}</Pill>
                      <span className="text-xs font-semibold tabular-nums text-muted-foreground">{cards.length}</span>
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">{kesShort(total)}</span>
                  </header>
                  <ul className="flex min-h-24 flex-1 flex-col gap-2">
                    {cards.length === 0 && (
                      <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/80 px-3 py-6 text-center text-xs text-muted-foreground">
                        {col.hint}
                      </li>
                    )}
                    {cards.map((c) => (
                      <ChaseCard
                        key={c.id}
                        item={c}
                        member={byId.get(c.memberId)}
                        config={config}
                        ownerName={staff.get(c.ownerId) ?? "Unassigned"}
                        dragging={dragId === c.id}
                        onDragStart={(e) => { e.dataTransfer.setData("text/plain", c.id); e.dataTransfer.effectAllowed = "move"; setDragId(c.id) }}
                        onDragEnd={() => { setDragId(null); setOverCol(null) }}
                        onMove={move}
                        onLog={onLog}
                        onRemove={onRemove}
                        onOpen={onOpen}
                      />
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

function ChaseCard({
  item,
  member,
  config,
  ownerName,
  dragging,
  onDragStart,
  onDragEnd,
  onMove,
  onLog,
  onRemove,
  onOpen,
}: {
  item: ChaseItem
  member?: Member
  config: RetentionConfig
  ownerName: string
  dragging: boolean
  onDragStart: (e: React.DragEvent) => void
  onDragEnd: () => void
  onMove: (id: string, s: ChaseStatus) => Promise<void> | void
  onLog: (id: string, t: string) => Promise<void>
  onRemove: (id: string) => Promise<void>
  onOpen: (m: Member) => void
}) {
  const [logging, setLogging] = useState(false)
  const [text, setText] = useState("")
  if (!member) return null
  const closed = item.status === "won" || item.status === "lost"
  const d = daysUntilIso(item.due)
  const overdue = !closed && d < 0
  const goalLabel = config.goals.find((g) => g.id === item.goal)?.label ?? item.goal
  const last = item.log[item.log.length - 1]

  const save = async (t: string) => {
    if (!t.trim()) return
    await onLog(item.id, t.trim())
    toast.success("Note logged")
    setText("")
    setLogging(false)
  }

  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "cursor-grab rounded-lg border border-border/70 bg-card p-3 shadow-sm active:cursor-grabbing",
        dragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-2">
        <MemberAvatar name={member.name} size="sm" />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpen(member)}
            className="block max-w-full truncate rounded text-left text-sm font-semibold text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {member.name}
          </button>
          <p className="text-xs tabular-nums text-muted-foreground">{perMonth(config, item.value)}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="-mr-1 -mt-1 size-7" aria-label={`Actions for ${member.name}`}>
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="text-xs text-muted-foreground">Move to</DropdownMenuLabel>
            {COLUMNS.filter((c) => c.id !== item.status).map((c) => (
              <DropdownMenuItem key={c.id} onSelect={() => void onMove(item.id, c.id)}>{c.label}</DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setLogging(true)}><NotebookPen className="size-4" /> Log a note</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => { void onRemove(item.id); toast.info("Removed from list") }}>
              <Trash2 className="size-4" /> Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Pill tone="violet">{goalLabel}</Pill>
        <span
          className={cn(
            "inline-flex items-center gap-1 text-xs font-medium tabular-nums",
            overdue ? "text-rose-700 dark:text-rose-300" : "text-muted-foreground",
          )}
        >
          <CalendarClock className="size-3.5" aria-hidden />
          {overdue ? `Overdue ${-d}d` : closed ? fmtIso(item.due) : d === 0 ? "Due today" : `Due ${fmtIso(item.due)}`}
        </span>
      </div>

      {(last || item.note) && (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {last ? last.text : item.note}
        </p>
      )}

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5">
          <span aria-hidden className="flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[9px] font-semibold text-foreground">{ownerName[0]}</span>
          <span className="truncate">{ownerName}</span>
        </span>
        <span className="shrink-0">{item.lastTouchAt ? `Touched ${timeAgo(item.lastTouchAt)}` : "No touch yet"}</span>
      </div>

      {!closed && !logging && (
        <Button variant="ghost" size="sm" className="mt-2 h-8 w-full justify-start px-2 text-xs text-muted-foreground" onClick={() => setLogging(true)}>
          <NotebookPen className="size-3.5" /> Quick log
        </Button>
      )}
      {logging && (
        <div className="mt-2 space-y-2">
          <div className="flex flex-wrap gap-1">
            {config.quickLogs.slice(0, 3).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void save(q)}
                className="rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {q}
              </button>
            ))}
          </div>
          <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); void save(text) }}>
            <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Called, will pay Friday" aria-label="Log a note" className="h-8 text-xs" />
            <Button type="submit" size="icon-sm" aria-label="Save note" disabled={!text.trim()}><Send className="size-3.5" /></Button>
          </form>
        </div>
      )}
    </li>
  )
}
