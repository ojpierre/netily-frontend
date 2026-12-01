"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Gift as GiftIcon, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { firstName, giftCost, kes, smsMeta } from "@/lib/retention/format"
import type { GiftInput, Member, RetentionConfig } from "@/lib/retention/types"
import { Icon, PhonePreview, SuccessPanel } from "./parts"

interface Props {
  config: RetentionConfig
  targets: Member[]
  onClose: () => void
  onConfirm: (input: GiftInput) => Promise<{ count: number; cost: number }>
}

export function GiftDialog({ config, targets, onClose, onConfirm }: Props) {
  const [giftId, setGiftId] = useState(config.gifts[0].id)
  const gift = config.gifts.find((g) => g.id === giftId)!
  const [amount, setAmount] = useState(gift.defaultAmount)
  const [note, setNote] = useState("")
  const [notify, setNotify] = useState(true)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ count: number; cost: number } | null>(null)

  const pick = (id: string) => {
    const g = config.gifts.find((x) => x.id === id)!
    setGiftId(id)
    setAmount(g.defaultAmount)
  }

  const safeAmount = Math.min(Math.max(amount || 0, 0), gift.max)
  const cost = useMemo(() => targets.reduce((s, m) => s + giftCost(gift, safeAmount, m), 0), [targets, gift, safeAmount])
  const sample = targets[0]
  const message = `Hi ${sample ? firstName(sample) : "there"}, a gift from us: ${gift.phrase(safeAmount)}.${note ? ` ${note}` : ""}`
  const smsCost = notify ? targets.length * smsMeta(message).segments * config.smsCostKes : 0
  const who = targets.length === 1 ? targets[0].name : `${targets.length} ${config.entityPlural}`

  const submit = async () => {
    if (safeAmount <= 0) return
    setBusy(true)
    const res = await onConfirm({ giftId, amount: safeAmount, note: note.trim(), notify })
    setBusy(false)
    setDone(res)
    toast.success(`Gift queued for ${res.count} ${res.count === 1 ? config.entitySingular : config.entityPlural}`)
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-xl">
        {done ? (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Gift sent</DialogTitle>
              <DialogDescription>Confirmation</DialogDescription>
            </DialogHeader>
            <SuccessPanel
              title={`Gift sent to ${done.count} ${done.count === 1 ? config.entitySingular : config.entityPlural}`}
              lines={[
                `${gift.phrase(safeAmount)} applied. Estimated revenue cost ${kes(done.cost)}.`,
                notify ? "They will get an SMS shortly." : "No SMS was sent.",
              ]}
            >
              <Button onClick={onClose} className="mt-2">Done</Button>
            </SuccessPanel>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <GiftIcon className="size-5" aria-hidden /> Send a gift
              </DialogTitle>
              <DialogDescription>
                Reward {who}. Gifts are logged on their profile so you can see what worked.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-foreground">Gift type</legend>
                <div role="radiogroup" aria-label="Gift type" className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                  {config.gifts.map((g) => {
                    const on = g.id === giftId
                    return (
                      <button
                        key={g.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => pick(g.id)}
                        className={cn(
                          "flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          on ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:bg-accent/60",
                        )}
                      >
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                          <Icon name={g.icon} className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium leading-tight text-foreground">{g.label}</span>
                          <span className="block text-xs leading-snug text-muted-foreground">{g.description}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <div>
                <Label htmlFor="gift-amount" className="mb-2 block">Amount ({gift.unitLabel})</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {gift.presets.map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={safeAmount === p}
                      onClick={() => setAmount(p)}
                      className={cn(
                        "h-9 min-w-12 rounded-full border px-3 text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        safeAmount === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent",
                      )}
                    >
                      {p.toLocaleString("en-KE")}
                    </button>
                  ))}
                  <Input
                    id="gift-amount"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={gift.max}
                    value={amount || ""}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="h-9 w-24"
                    aria-describedby="gift-max"
                  />
                  <span id="gift-max" className="text-xs text-muted-foreground">max {gift.max.toLocaleString("en-KE")}</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label htmlFor="gift-note">Personal note (optional)</Label>
                  <span className="text-xs text-muted-foreground">{note.length}/80</span>
                </div>
                <Textarea
                  id="gift-note"
                  value={note}
                  maxLength={80}
                  rows={2}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Thanks for being with us!"
                />
                <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-foreground">
                  <Checkbox checked={notify} onCheckedChange={(v) => setNotify(v === true)} />
                  Tell them by SMS
                </label>
              </div>

              {notify && <PhonePreview text={message} />}

              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-sm font-semibold text-foreground">
                  This gift costs you about {kes(cost)} in revenue
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {targets.length > 1 ? `About ${kes(cost / Math.max(1, targets.length))} each. ` : ""}
                  {notify ? `Plus about ${kes(smsCost)} in SMS. ` : ""}
                  Based on each {config.entitySingular}'s plan price.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={submit} disabled={busy || safeAmount <= 0}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <GiftIcon className="size-4" />}
                Send gift to {targets.length === 1 ? "1 " + config.entitySingular : `${targets.length} ${config.entityPlural}`}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
