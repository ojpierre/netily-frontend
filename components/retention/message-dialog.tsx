"use client"

import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { Loader2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { isoFromOffset, kes, renderTemplate, smsMeta } from "@/lib/retention/format"
import type { Channel, Member, MessageInput, RetentionConfig } from "@/lib/retention/types"
import { PhonePreview, SuccessPanel } from "./parts"

interface Props {
  config: RetentionConfig
  targets: Member[]
  initialTemplateId?: string
  onClose: () => void
  onConfirm: (input: MessageInput) => Promise<{ count: number; cost: number; scheduled: boolean }>
}

export function MessageDialog({ config, targets, initialTemplateId, onClose, onConfirm }: Props) {
  const startTpl = config.templates.find((t) => t.id === initialTemplateId) ?? config.templates[0]
  const [channel, setChannel] = useState<Channel>(config.channels[0])
  const [templateId, setTemplateId] = useState(startTpl.id)
  const [body, setBody] = useState(startTpl.body)
  const [subject, setSubject] = useState(startTpl.subject ?? "")
  const [when, setWhen] = useState<"now" | "later">("now")
  const [at, setAt] = useState(`${isoFromOffset(1)}T09:00`)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ count: number; cost: number; scheduled: boolean } | null>(null)
  const ref = useRef<HTMLTextAreaElement>(null)

  const sample = targets[0]
  const preview = useMemo(() => renderTemplate(body, sample, config), [body, sample, config])
  const subjectPreview = useMemo(() => renderTemplate(subject, sample, config), [subject, sample, config])
  const meta = smsMeta(preview)
  const cost = channel === "sms" ? targets.length * meta.segments * config.smsCostKes : 0
  const who = targets.length === 1 ? targets[0].name : `${targets.length} ${config.entityPlural}`
  const over = channel === "sms" && meta.segments > 3

  const applyTemplate = (id: string) => {
    const t = config.templates.find((x) => x.id === id)!
    setTemplateId(id)
    setBody(t.body)
    setSubject(t.subject ?? "")
    requestAnimationFrame(() => ref.current?.focus())
  }

  const insert = (token: string) => {
    const el = ref.current
    if (!el) return setBody((b) => b + token)
    const s = el.selectionStart ?? body.length
    const e = el.selectionEnd ?? body.length
    const next = body.slice(0, s) + token + body.slice(e)
    setBody(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + token.length, s + token.length)
    })
  }

  const submit = async () => {
    if (!body.trim()) return
    setBusy(true)
    const res = await onConfirm({
      channel,
      subject: channel === "email" ? subject : undefined,
      body,
      scheduleAt: when === "later" ? new Date(at).getTime() : null,
    })
    setBusy(false)
    setDone(res)
    toast.success(res.scheduled ? `Scheduled for ${res.count} ${config.entityPlural}` : `${channel.toUpperCase()} sent to ${res.count} ${config.entityPlural}`)
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {done ? (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Message sent</DialogTitle>
              <DialogDescription>Confirmation</DialogDescription>
            </DialogHeader>
            <SuccessPanel
              title={done.scheduled ? `Scheduled for ${done.count} ${config.entityPlural}` : `Sent to ${done.count} ${done.count === 1 ? config.entitySingular : config.entityPlural}`}
              lines={[done.cost > 0 ? `Estimated SMS cost ${kes(done.cost)}.` : "No SMS cost for email.", "Replies and renewals will show on each profile."]}
            >
              <Button onClick={onClose} className="mt-2">Done</Button>
            </SuccessPanel>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{config.channels.length > 1 ? "Send a message" : "Send an SMS"}</DialogTitle>
              <DialogDescription>To {who}. Merge fields are filled in for each person.</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {config.channels.length > 1 && (
                <div role="radiogroup" aria-label="Channel" className="inline-flex rounded-lg bg-muted p-1">
                  {config.channels.map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={channel === c}
                      onClick={() => setChannel(c)}
                      className={cn(
                        "rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        channel === c ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {c === "sms" ? "SMS" : "Email"}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <p className="mb-2 text-sm font-medium text-foreground">Template</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Template">
                  {config.templates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={templateId === t.id}
                      onClick={() => applyTemplate(t.id)}
                      className={cn(
                        "h-8 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        templateId === t.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {channel === "email" && (
                <div>
                  <Label htmlFor="msg-subject" className="mb-1.5 block">Subject</Label>
                  <Input id="msg-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                </div>
              )}

              <div>
                <Label htmlFor="msg-body" className="mb-1.5 block">Message</Label>
                <Textarea
                  id="msg-body"
                  ref={ref}
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your message..."
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5" aria-label="Insert merge field">
                    {config.mergeFields.map((f) => (
                      <button
                        key={f.token}
                        type="button"
                        onClick={() => insert(f.token)}
                        title={`Insert ${f.label}`}
                        className="rounded-md border border-border bg-muted/60 px-2 py-1 text-[11px] font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {f.token}
                      </button>
                    ))}
                  </div>
                  {channel === "sms" && (
                    <p className={cn("text-xs tabular-nums", over ? "font-semibold text-amber-700 dark:text-amber-300" : "text-muted-foreground")} aria-live="polite">
                      {meta.chars} chars, {meta.segments} SMS ({meta.perSegment}/segment)
                    </p>
                  )}
                </div>
              </div>

              <PhonePreview
                label={`Preview for ${sample ? sample.contact ?? sample.name : "customer"}`}
                text={channel === "email" && subject ? `${subjectPreview}\n\n${preview}` : preview}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium text-foreground">When</p>
                  <div role="radiogroup" aria-label="Schedule" className="inline-flex rounded-lg bg-muted p-1">
                    {(["now", "later"] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        role="radio"
                        aria-checked={when === w}
                        onClick={() => setWhen(w)}
                        className={cn(
                          "rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          when === w ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {w === "now" ? "Send now" : "Schedule"}
                      </button>
                    ))}
                  </div>
                  {when === "later" && (
                    <Input type="datetime-local" aria-label="Send at" value={at} onChange={(e) => setAt(e.target.value)} className="mt-2" />
                  )}
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm">
                  <p className="font-semibold text-foreground">
                    {targets.length} recipient{targets.length === 1 ? "" : "s"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {channel === "sms" ? `Estimated cost ${kes(cost)} at ${config.smsCostKes.toFixed(2)} per segment` : "Email is free to send"}
                  </p>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={submit} disabled={busy || !body.trim()}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                {when === "later" ? "Schedule" : "Send"} to {targets.length}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
