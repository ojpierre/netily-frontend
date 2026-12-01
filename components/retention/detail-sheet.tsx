"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Gift, ListPlus, Mail, MapPin, MessageSquare, NotebookPen, Phone, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { fmtOffset, kes, monthlyHeader, timeAgo, toneText } from "@/lib/retention/format"
import type { ActivityEntry, ChaseItem, Member, RetentionConfig } from "@/lib/retention/types"
import { ExpiryPill, KindBadge, MemberAvatar, Pill, ScorePill, TagChip } from "./parts"

const KIND_ICON = { gift: Gift, sms: MessageSquare, email: Mail, chase: ListPlus, note: NotebookPen, campaign: Send } as const

interface Props {
  member: Member | null
  config: RetentionConfig
  scoreKind: "risk" | "loyalty"
  chaseItem?: ChaseItem
  activity: ActivityEntry[]
  onClose: () => void
  onGift: (m: Member) => void
  onMessage: (m: Member) => void
  onChase: (m: Member) => void
  onNote: (memberId: string, text: string) => Promise<void>
}

export function DetailSheet({ member, config, scoreKind, chaseItem, activity, onClose, onGift, onMessage, onChase, onNote }: Props) {
  const [note, setNote] = useState("")
  const m = member
  const score = m ? (scoreKind === "risk" ? m.churnRisk : m.loyalty) : 0
  const goal = config.goals.find((g) => g.id === chaseItem?.goal)?.label

  const timeline = m
    ? [
        ...activity.filter((a) => a.memberId === m.id).map((a) => ({ at: a.at, text: a.text, kind: a.kind, by: a.by })),
        ...(chaseItem?.log ?? []).map((l) => ({ at: l.at, text: l.text, kind: "note" as const, by: l.by })),
      ].sort((a, b) => b.at - a.at)
    : []

  return (
    <Sheet open={!!m} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        {m && (
          <>
            <SheetHeader className="space-y-3 border-b border-border p-5 pr-12">
              <div className="flex items-start gap-3">
                <MemberAvatar name={m.name} size="lg" />
                <div className="min-w-0">
                  <SheetTitle className="truncate text-lg">{m.name}</SheetTitle>
                  <SheetDescription className="truncate">
                    {m.contact ? `${m.contact} · ` : ""}{config.entitySingular} for {m.tenureMonths < 1 ? "under a month" : `${m.tenureMonths} month${m.tenureMonths === 1 ? "" : "s"}`}
                  </SheetDescription>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <KindBadge kind={m.kind} />
                    <ExpiryPill m={m} />
                    {chaseItem && <Pill tone="violet">On {config.chaseTitle.toLowerCase()}</Pill>}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <a href={`tel:${m.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 rounded hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Phone className="size-3.5" aria-hidden /> {m.phone}
                </a>
                {m.email && <span className="inline-flex min-w-0 items-center gap-1.5"><Mail className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{m.email}</span></span>}
                <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden /> {m.town}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => onMessage(m)}><MessageSquare className="size-4" /> Message</Button>
                <Button size="sm" variant="secondary" onClick={() => onGift(m)}><Gift className="size-4" /> Gift</Button>
                <Button size="sm" variant="secondary" disabled={!!chaseItem} onClick={() => onChase(m)}><ListPlus className="size-4" /> {chaseItem ? "On list" : "Chase"}</Button>
              </div>
            </SheetHeader>

            <div className="space-y-6 p-5">
              <dl className="grid grid-cols-2 gap-3">
                {[
                  [config.planLabel, `${m.planName}`],
                  [monthlyHeader(config), kes(m.monthlyValue)],
                  [config.valueLabel, kes(m.lifetimeValue)],
                  ["Last payment", m.lastPaymentDaysAgo === null ? "None yet" : `${fmtOffset(-m.lastPaymentDaysAgo)} · ${kes(m.lastPaymentAmount)}`],
                  [config.statLabel, `${m.stat.toLocaleString("en-KE")} ${config.statUnit}`.trim()],
                  ["Trend", `${m.statTrendPct > 0 ? "+" : ""}${m.statTrendPct}% vs last month`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-border/70 bg-card p-2.5">
                    <dt className="text-xs text-muted-foreground">{k}</dt>
                    <dd className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>

              <section aria-labelledby="score-h">
                <div className="mb-2 flex items-center justify-between">
                  <h3 id="score-h" className="text-sm font-semibold text-foreground">Why this score</h3>
                  <ScorePill m={m} kind={scoreKind} names={config.scoreNames} />
                </div>
                <div
                  className="h-2 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuenow={score}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={scoreKind === "risk" ? config.scoreNames.risk : config.scoreNames.loyalty}
                >
                  <div
                    className={cn("h-full rounded-full", scoreKind === "risk" ? (score >= 70 ? "bg-rose-500" : score >= 45 ? "bg-amber-500" : "bg-emerald-500") : "bg-emerald-500")}
                    style={{ width: `${score}%` }}
                  />
                </div>
                <ul className="mt-3 space-y-1.5">
                  {m.factors.map((f) => {
                    const good = scoreKind === "risk" ? f.delta > 0 : f.delta > 0
                    return (
                      <li key={f.label} className="flex items-start justify-between gap-3 text-sm">
                        <span className="text-foreground">{f.label}</span>
                        <span className={cn("shrink-0 text-xs font-semibold tabular-nums", good ? toneText.emerald : toneText.rose)}>
                          {f.delta > 0 ? "+" : ""}{f.delta}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </section>

              {m.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">{m.tags.map((t) => <TagChip key={t}>{t}</TagChip>)}</div>
              )}

              {chaseItem && (
                <section aria-labelledby="chase-h" className="rounded-lg border border-border/70 bg-card p-3">
                  <h3 id="chase-h" className="text-sm font-semibold text-foreground">{config.chaseTitle}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {goal} · owner {config.staff.find((s) => s.id === chaseItem.ownerId)?.name ?? "unassigned"} · status <span className="font-medium text-foreground">{chaseItem.status}</span>
                  </p>
                  {chaseItem.note && <p className="mt-1 text-sm text-foreground">{chaseItem.note}</p>}
                </section>
              )}

              <section aria-labelledby="pay-h">
                <h3 id="pay-h" className="mb-3 text-sm font-semibold text-foreground">Payment history</h3>
                {m.payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No payments yet.</p>
                ) : (
                  <ol className="relative space-y-3 border-l border-border pl-4">
                    {m.payments.map((p, i) => (
                      <li key={i} className="relative">
                        <span
                          aria-hidden
                          className={cn(
                            "absolute -left-[21px] top-1.5 size-2.5 rounded-full ring-4 ring-background",
                            p.status === "paid" ? "bg-emerald-500" : p.status === "late" ? "bg-amber-500" : "bg-rose-500",
                          )}
                        />
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-medium tabular-nums text-foreground">{fmtOffset(-p.daysAgo)} · {kes(p.amount)}</span>
                          <Pill tone={p.status === "paid" ? "emerald" : p.status === "late" ? "amber" : "rose"}>{p.status}</Pill>
                        </div>
                        <p className="text-xs text-muted-foreground">{p.method}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <section aria-labelledby="act-h">
                <h3 id="act-h" className="mb-3 text-sm font-semibold text-foreground">Activity</h3>
                <form
                  className="mb-3 flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!note.trim()) return
                    await onNote(m.id, note.trim())
                    toast.success("Note added")
                    setNote("")
                  }}
                >
                  <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note..." aria-label="Add a note" />
                  <Button type="submit" size="icon" aria-label="Save note" disabled={!note.trim()}><Send className="size-4" /></Button>
                </form>
                {timeline.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
                    No gifts, messages or notes yet. Anything you send shows up here.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {timeline.map((a, i) => {
                      const I = KIND_ICON[a.kind]
                      return (
                        <li key={i} className="flex gap-3">
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-foreground"><I className="size-3.5" aria-hidden /></span>
                          <div className="min-w-0">
                            <p className="text-sm text-foreground">{a.text}</p>
                            <p className="text-xs text-muted-foreground">{a.by} · {timeAgo(a.at)}</p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
