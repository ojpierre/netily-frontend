"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ListPlus, Loader2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { isoFromOffset, kes } from "@/lib/retention/format"
import type { ChaseInput, Member, RetentionConfig } from "@/lib/retention/types"
import { ExpiryPill, MemberAvatar, SuccessPanel } from "./parts"

export function ChaseDialog({
  config,
  targets,
  onClose,
  onConfirm,
}: {
  config: RetentionConfig
  targets: Member[]
  onClose: () => void
  onConfirm: (input: ChaseInput) => Promise<{ added: number; skipped: number }>
}) {
  const [ownerId, setOwnerId] = useState(config.staff[0].id)
  const [goal, setGoal] = useState(config.goals[0].id)
  const [due, setDue] = useState(isoFromOffset(3))
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ added: number; skipped: number } | null>(null)
  const who = targets.length === 1 ? targets[0].name : `${targets.length} ${config.entityPlural}`
  const list = config.chaseTitle.toLowerCase()

  const submit = async () => {
    setBusy(true)
    const res = await onConfirm({ ownerId, goal, due, note: note.trim() })
    setBusy(false)
    setDone(res)
    if (res.added > 0) toast.success(`${res.added} added to your ${list}`)
    else toast.info("Already on your list")
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        {done ? (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Added</DialogTitle>
              <DialogDescription>Confirmation</DialogDescription>
            </DialogHeader>
            <SuccessPanel
              title={done.added > 0 ? `${done.added} added to your ${list}` : "Nothing new to add"}
              lines={[
                done.skipped > 0 ? `${done.skipped} ${done.skipped === 1 ? "was" : "were"} already on the list.` : "Find them in the Pipeline tab, under To contact.",
              ]}
            >
              <Button onClick={onClose} className="mt-2">Done</Button>
            </SuccessPanel>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ListPlus className="size-5" aria-hidden /> Add to {list}
              </DialogTitle>
              <DialogDescription>Assign {who} to someone on your team and set a goal.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <div>
                  <Label htmlFor="chase-owner" className="mb-1.5 block">Owner</Label>
                  <Select value={ownerId} onValueChange={setOwnerId}>
                    <SelectTrigger id="chase-owner" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {config.staff.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="chase-due" className="mb-1.5 block">Due date</Label>
                  <Input id="chase-due" type="date" value={due} min={isoFromOffset(0)} onChange={(e) => setDue(e.target.value)} />
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-foreground">Goal</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Goal">
                  {config.goals.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      role="radio"
                      aria-checked={goal === g.id}
                      onClick={() => setGoal(g.id)}
                      className={cn(
                        "h-8 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        goal === g.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent",
                      )}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="chase-note" className="mb-1.5 block">Note</Label>
                <Textarea id="chase-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should the owner say or offer?" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={submit} disabled={busy || !due}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <ListPlus className="size-4" />}
                Add {targets.length === 1 ? "1" : targets.length} to {list}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function CustomerPicker({
  config,
  members,
  chaseIds,
  onClose,
  onPick,
}: {
  config: RetentionConfig
  members: Member[]
  chaseIds: Set<string>
  onClose: () => void
  onPick: (picked: Member[]) => void
}) {
  const [q, setQ] = useState("")
  const [sel, setSel] = useState<Set<string>>(new Set())
  const results = useMemo(() => {
    const n = q.trim().toLowerCase()
    const rows = n ? members.filter((m) => `${m.name} ${m.contact ?? ""} ${m.phone} ${m.town}`.toLowerCase().includes(n)) : members
    return rows.slice(0, 40)
  }, [members, q])

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add {config.entitySingular} to chase</DialogTitle>
          <DialogDescription>Search all {members.length} {config.entityPlural}, not only the ones in a segment.</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone or town" aria-label={`Search all ${config.entityPlural}`} className="pl-9" />
        </div>
        <ul className="max-h-[45vh] space-y-1 overflow-y-auto rounded-lg border border-border p-1" aria-label="Results">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">No matches</li>}
          {results.map((m) => {
            const already = chaseIds.has(m.id)
            return (
              <li key={m.id}>
                <label className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-accent/60", already && "cursor-not-allowed opacity-60")}>
                  <Checkbox
                    disabled={already}
                    checked={sel.has(m.id)}
                    onCheckedChange={() => setSel((p) => { const n = new Set(p); if (n.has(m.id)) n.delete(m.id); else n.add(m.id); return n })}
                    aria-label={`Select ${m.name}`}
                  />
                  <MemberAvatar name={m.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{m.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.phone} · {kes(m.monthlyValue)}</span>
                  </span>
                  {already ? <span className="text-xs font-medium text-violet-700 dark:text-violet-300">On list</span> : <ExpiryPill m={m} />}
                </label>
              </li>
            )
          })}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={sel.size === 0} onClick={() => onPick(members.filter((m) => sel.has(m.id)))}>
            Continue with {sel.size}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
