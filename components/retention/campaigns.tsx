"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ArrowLeft, ArrowRight, Check, Loader2, Megaphone, Plus, Rocket } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { giftCost, isoFromOffset, kes, kesShort, renderTemplate, smsMeta } from "@/lib/retention/format"
import type { Campaign, CampaignDraft, Channel, Member, RetentionConfig, Tone } from "@/lib/retention/types"
import { Icon, PhonePreview, Pill, SuccessPanel } from "./parts"

const STATUS_TONE: Record<Campaign["status"], Tone> = { running: "sky", completed: "emerald", scheduled: "amber" }

function roi(c: Campaign) {
  if (c.cost <= 0) return c.recovered > 0 ? "Free" : "-"
  if (c.recovered <= 0) return "-"
  return fmtRoi(c.recovered / c.cost)
}

const fmtRoi = (r: number) => (r >= 50 ? "50x+" : `${r.toFixed(1)}x`)

export function CampaignsPanel({
  loading,
  config,
  campaigns,
  onNew,
}: {
  loading?: boolean
  config: RetentionConfig
  campaigns: Campaign[]
  onNew: () => void
}) {
  const totals = useMemo(
    () => ({
      sent: campaigns.reduce((s, c) => s + c.sent, 0),
      renewed: campaigns.reduce((s, c) => s + c.renewed, 0),
      recovered: campaigns.reduce((s, c) => s + c.recovered, 0),
      cost: campaigns.reduce((s, c) => s + c.cost, 0),
    }),
    [campaigns],
  )
  const segLabel = (id: string) => config.segments.find((s) => s.id === id)?.label ?? id

  if (loading) return <Skeleton className="h-72 rounded-xl" />

  return (
    <div className="@container min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Campaigns</h2>
          <p className="text-sm text-muted-foreground">{config.campaignIntro}</p>
        </div>
        <Button onClick={onNew} className="shrink-0"><Plus className="size-4" /> New campaign</Button>
      </div>

      {campaigns.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><Megaphone className="size-5" aria-hidden /></span>
          <p className="font-semibold text-foreground">No campaigns yet</p>
          <p className="max-w-sm text-sm text-muted-foreground">Pick a segment, add an offer and send. Results show up here as {config.entityPlural} respond.</p>
          <Button onClick={onNew}><Plus className="size-4" /> New campaign</Button>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
            {[
              ["Messages sent", totals.sent.toLocaleString("en-KE")],
              ["Renewed", totals.renewed.toLocaleString("en-KE")],
              ["Recovered", kesShort(totals.recovered)],
              ["Overall return", totals.cost > 0 ? fmtRoi(totals.recovered / totals.cost) : "-"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-border/70 bg-card p-3.5 shadow-sm">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-foreground">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="hidden overflow-hidden rounded-xl border border-border/70 bg-card shadow-sm @3xl:block">
            <table className="w-full text-sm">
              <caption className="sr-only">Campaigns</caption>
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-2.5">Campaign</th>
                  <th className="px-2 py-2.5">Segment</th>
                  <th className="px-2 py-2.5">Channel</th>
                  <th className="px-2 py-2.5 text-right">Sent</th>
                  <th className="px-2 py-2.5 text-right">Responded</th>
                  <th className="px-2 py-2.5 text-right">Renewed</th>
                  <th className="px-2 py-2.5 text-right">Recovered</th>
                  <th className="px-4 py-2.5 text-right">ROI</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{c.name}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill>
                        <span className="truncate">{c.offer}</span>
                      </div>
                    </td>
                    <td className="px-2 py-3 text-foreground">{segLabel(c.segmentId)}</td>
                    <td className="px-2 py-3 uppercase text-muted-foreground">{c.channel}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{c.sent}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{c.responded}</td>
                    <td className="px-2 py-3 text-right tabular-nums">{c.renewed}</td>
                    <td className="px-2 py-3 text-right font-medium tabular-nums">{kes(c.recovered)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">{roi(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2 @3xl:hidden">
            {campaigns.map((c) => (
              <li key={c.id} className="rounded-xl border border-border/70 bg-card p-3.5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{segLabel(c.segmentId)} · <span className="uppercase">{c.channel}</span> · {c.offer}</p>
                  </div>
                  <Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill>
                </div>
                <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                  {[["Sent", c.sent], ["Replied", c.responded], ["Renewed", c.renewed], ["ROI", roi(c)]].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-muted/50 px-1 py-1.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-semibold tabular-nums text-foreground">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-muted-foreground">Recovered <span className="font-semibold text-foreground">{kes(c.recovered)}</span></p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

const STEPS = ["Audience", "Offer", "Message", "Review"]

export function CampaignWizard({
  config,
  members,
  initialSegmentId,
  onClose,
  onLaunch,
}: {
  config: RetentionConfig
  members: Member[]
  initialSegmentId?: string
  onClose: () => void
  onLaunch: (d: CampaignDraft) => Promise<Campaign>
}) {
  const [step, setStep] = useState(0)
  const [segmentId, setSegmentId] = useState(initialSegmentId ?? config.segments[0].id)
  const segment = config.segments.find((s) => s.id === segmentId)!
  const [name, setName] = useState("")
  const [giftId, setGiftId] = useState<string | null>(null)
  const gift = config.gifts.find((g) => g.id === giftId) ?? null
  const [amount, setAmount] = useState(0)
  const [channel, setChannel] = useState<Channel | "sms+email">(config.channels[0])
  const [templateId, setTemplateId] = useState(segment.templateId)
  const [body, setBody] = useState(config.templates.find((t) => t.id === segment.templateId)?.body ?? "")
  const [when, setWhen] = useState<"now" | "later">("now")
  const [at, setAt] = useState(`${isoFromOffset(1)}T09:00`)
  const [busy, setBusy] = useState(false)
  const [launched, setLaunched] = useState<Campaign | null>(null)

  const audience = useMemo(() => members.filter((m) => m.segments.includes(segmentId)), [members, segmentId])
  const counts = useMemo(() => new Map(config.segments.map((s) => [s.id, members.filter((m) => m.segments.includes(s.id)).length])), [config.segments, members])
  const campaignName = name.trim() || `${segment.label} campaign`
  const sample = audience[0]
  const preview = renderTemplate(body, sample, config)
  const meta = smsMeta(preview)
  const smsCount = channel === "email" ? 0 : audience.length
  const estCost = smsCount * meta.segments * config.smsCostKes
  const revenueCost = gift ? audience.reduce((s, m) => s + giftCost(gift, amount, m), 0) : 0

  const pickSegment = (id: string) => {
    const s = config.segments.find((x) => x.id === id)!
    setSegmentId(id)
    setTemplateId(s.templateId)
    setBody(config.templates.find((t) => t.id === s.templateId)?.body ?? "")
  }

  const launch = async () => {
    setBusy(true)
    const c = await onLaunch({
      name: campaignName,
      segmentId,
      giftId,
      giftAmount: amount,
      channel: channel as Campaign["channel"],
      body,
      scheduleAt: when === "later" ? new Date(at).getTime() : null,
      audience: audience.length,
      estCost,
      revenueCost,
    })
    setBusy(false)
    setLaunched(c)
    toast.success(when === "later" ? "Campaign scheduled" : "Campaign launched")
  }

  const canNext = step === 0 ? audience.length > 0 : step === 1 ? !gift || amount > 0 : step === 2 ? body.trim().length > 0 : true

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {launched ? (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Campaign launched</DialogTitle>
              <DialogDescription>Confirmation</DialogDescription>
            </DialogHeader>
            <SuccessPanel
              title={launched.status === "scheduled" ? "Campaign scheduled" : "Campaign launched"}
              lines={[`${launched.name} will reach ${audience.length} ${config.entityPlural}.`, "Track replies and renewals on the Campaigns tab."]}
            >
              <Button onClick={onClose} className="mt-2">View campaigns</Button>
            </SuccessPanel>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Rocket className="size-5" aria-hidden /> New campaign</DialogTitle>
              <DialogDescription>Step {step + 1} of 4: {STEPS[step]}</DialogDescription>
            </DialogHeader>

            <ol className="flex items-center gap-1.5" aria-label="Progress">
              {STEPS.map((s, i) => (
                <li key={s} className="flex flex-1 items-center gap-1.5" aria-current={i === step ? "step" : undefined}>
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      i < step ? "bg-emerald-600 text-white" : i === step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {i < step ? <Check className="size-3.5" aria-hidden /> : i + 1}
                  </span>
                  <span className={cn("hidden text-xs font-medium sm:block", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
                  {i < STEPS.length - 1 && <span className="h-px flex-1 bg-border" aria-hidden />}
                </li>
              ))}
            </ol>

            <div className="min-h-[18rem] space-y-4">
              {step === 0 && (
                <>
                  <div>
                    <Label htmlFor="cmp-name" className="mb-1.5 block">Campaign name</Label>
                    <Input id="cmp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={`${segment.label} campaign`} />
                  </div>
                  <div role="radiogroup" aria-label="Segment" className="grid gap-2 min-[480px]:grid-cols-2">
                    {config.segments.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={s.id === segmentId}
                        onClick={() => pickSegment(s.id)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          s.id === segmentId ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:bg-accent/60",
                        )}
                      >
                        <Icon name={s.icon} className="size-4 shrink-0 text-foreground" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{s.label}</span>
                        <span className="text-xs font-semibold tabular-nums text-muted-foreground">{counts.get(s.id)}</span>
                      </button>
                    ))}
                  </div>
                  <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground"><span className="font-medium text-foreground">Recommended play:</span> {segment.play}</p>
                </>
              )}

              {step === 1 && (
                <>
                  <div role="radiogroup" aria-label="Offer" className="grid gap-2 min-[480px]:grid-cols-2">
                    {[{ id: null as string | null, label: "No offer", description: "Message only", icon: "message" as const }, ...config.gifts].map((g) => (
                      <button
                        key={g.id ?? "none"}
                        type="button"
                        role="radio"
                        aria-checked={giftId === g.id}
                        onClick={() => { setGiftId(g.id); const def = config.gifts.find((x) => x.id === g.id); setAmount(def?.defaultAmount ?? 0) }}
                        className={cn(
                          "flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          giftId === g.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border bg-card hover:bg-accent/60",
                        )}
                      >
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"><Icon name={g.icon} className="size-4" /></span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-foreground">{g.label}</span>
                          <span className="block text-xs text-muted-foreground">{g.description}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  {gift && (
                    <div>
                      <Label className="mb-2 block">Amount ({gift.unitLabel})</Label>
                      <div className="flex flex-wrap items-center gap-2">
                        {gift.presets.map((p) => (
                          <button
                            key={p}
                            type="button"
                            aria-pressed={amount === p}
                            onClick={() => setAmount(p)}
                            className={cn("h-9 min-w-12 rounded-full border px-3 text-sm font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", amount === p ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent")}
                          >
                            {p.toLocaleString("en-KE")}
                          </button>
                        ))}
                        <Input type="number" aria-label="Custom amount" min={1} max={gift.max} value={amount || ""} onChange={(e) => setAmount(Math.min(Number(e.target.value), gift.max))} className="h-9 w-24" />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">Costs about {kes(revenueCost)} in revenue across {audience.length} {config.entityPlural}.</p>
                    </div>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  {config.channels.length > 1 && (
                    <div role="radiogroup" aria-label="Channel" className="inline-flex rounded-lg bg-muted p-1">
                      {([["sms", "SMS"], ["email", "Email"], ["sms+email", "Both"]] as const).map(([v, l]) => (
                        <button key={v} type="button" role="radio" aria-checked={channel === v} onClick={() => setChannel(v)} className={cn("rounded-md px-3.5 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", channel === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{l}</button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Template">
                    {config.templates.map((t) => (
                      <button key={t.id} type="button" role="radio" aria-checked={templateId === t.id} onClick={() => { setTemplateId(t.id); setBody(t.body) }} className={cn("h-8 rounded-full border px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", templateId === t.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent")}>{t.label}</button>
                    ))}
                  </div>
                  <div>
                    <Label htmlFor="cmp-body" className="mb-1.5 block">Message</Label>
                    <Textarea id="cmp-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
                    <p className="mt-1.5 text-right text-xs tabular-nums text-muted-foreground">{meta.chars} chars, {meta.segments} SMS</p>
                  </div>
                  <PhonePreview text={preview} label={`Preview for ${sample ? sample.contact ?? sample.name : "customer"}`} />
                </>
              )}

              {step === 3 && (
                <>
                  <dl className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
                    {[
                      ["Campaign", campaignName],
                      ["Audience", `${audience.length} ${config.entityPlural} in ${segment.label}`],
                      ["Offer", gift ? gift.phrase(amount) : "No offer"],
                      ["Channel", channel === "sms+email" ? "SMS and email" : channel.toUpperCase()],
                      ["Message cost", channel === "email" ? "Free" : `${kes(estCost)} (${meta.segments} segment${meta.segments === 1 ? "" : "s"} each)`],
                      ["Offer cost", gift ? `about ${kes(revenueCost)} in revenue` : "None"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex items-start justify-between gap-4 px-3.5 py-2.5">
                        <dt className="text-muted-foreground">{k}</dt>
                        <dd className="text-right font-medium text-foreground">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div>
                    <p className="mb-2 text-sm font-medium text-foreground">When</p>
                    <div role="radiogroup" aria-label="Schedule" className="inline-flex rounded-lg bg-muted p-1">
                      {(["now", "later"] as const).map((w) => (
                        <button key={w} type="button" role="radio" aria-checked={when === w} onClick={() => setWhen(w)} className={cn("rounded-md px-4 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", when === w ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{w === "now" ? "Send now" : "Schedule"}</button>
                      ))}
                    </div>
                    {when === "later" && <Input type="datetime-local" aria-label="Send at" value={at} onChange={(e) => setAt(e.target.value)} className="mt-2 max-w-xs" />}
                  </div>
                </>
              )}
            </div>

            <DialogFooter className="sm:justify-between">
              <Button variant="ghost" onClick={step === 0 ? onClose : () => setStep(step - 1)}>
                {step === 0 ? "Cancel" : <><ArrowLeft className="size-4" /> Back</>}
              </Button>
              {step < 3 ? (
                <Button onClick={() => setStep(step + 1)} disabled={!canNext}>Next <ArrowRight className="size-4" /></Button>
              ) : (
                <Button onClick={launch} disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />} {when === "later" ? "Schedule campaign" : "Launch campaign"}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
