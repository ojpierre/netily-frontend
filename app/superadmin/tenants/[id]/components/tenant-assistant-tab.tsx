"use client"

// Tenant detail › Assistant: switch it on or off for this tenant, then see how
// it is used. Counts only; conversation text is never shown here.
import { useCallback, useEffect, useState } from "react"
import { Lock, Power, ShieldCheck, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { superadminApi, type AssistantAnalytics, type AssistantControls } from "@/lib/superadmin-api"
import { Bone, EmptyState, Panel, Pill, StatTile, fdatetime, num } from "./kit"
import { RevenueChart } from "./revenue-chart"

const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((100 * part) / whole)}%` : "—")

export function TenantAssistantTab({ tenantId }: { tenantId: string }) {
  const [data, setData] = useState<AssistantAnalytics | null>(null)
  const [controls, setControls] = useState<AssistantControls | null>(null)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const [saving, setSaving] = useState(false)
  const [confirmOff, setConfirmOff] = useState(false)

  useEffect(() => {
    let current = true
    setError(false)
    Promise.allSettled([superadminApi.getTenantAssistant(tenantId, 30), superadminApi.getTenantAssistantControls(tenantId)]).then(([a, c]) => {
      if (!current) return
      if (a.status === "fulfilled") setData(a.value)
      if (c.status === "fulfilled") setControls(c.value)
      if (a.status === "rejected" && c.status === "rejected") setError(true)
    })
    return () => {
      current = false
    }
  }, [tenantId, revision])

  const setEnabled = useCallback(
    async (enabled: boolean) => {
      setSaving(true)
      try {
        const res = await superadminApi.setTenantAssistantEnabled(tenantId, enabled)
        setControls(res)
        toast.success(`Assistant turned ${enabled ? "on" : "off"} for this tenant`)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not change the assistant setting")
      } finally {
        setSaving(false)
        setConfirmOff(false)
      }
    },
    [tenantId],
  )

  if (error)
    return (
      <Panel title="Assistant data unavailable">
        <Button variant="outline" onClick={() => setRevision((v) => v + 1)}>
          Try again
        </Button>
      </Panel>
    )
  if (!data && !controls) return <Bone className="h-48" />

  const totals = data?.totals ?? {}
  const ratings = (totals.feedback_up ?? 0) + (totals.feedback_down ?? 0)
  const classified = totals.classified_turns ?? totals.turns ?? 0
  const daily = data?.daily ?? []
  const platform = controls?.platform

  return (
    <div className="space-y-4">
      {controls && platform && (
        <Panel
          title="Assistant access"
          icon={Power}
          description="When off, this tenant's staff no longer see the assistant, its insights or the greeting card ask bar. History stays."
          action={
            <div className="flex items-center gap-3">
              <Pill tone={controls.enabled ? "good" : "neutral"} dot>
                {controls.enabled ? "On" : "Off"}
              </Pill>
              <Switch
                checked={controls.enabled}
                disabled={saving}
                aria-label="Assistant enabled for this tenant"
                onCheckedChange={(next) => (next ? setEnabled(true) : setConfirmOff(true))}
              />
            </div>
          }
        >
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-950/50 p-3">
              <dt className="text-xs text-slate-500">Platform</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-slate-100">
                {platform.kill_switch_on ? (
                  <>
                    <Lock className="h-3.5 w-3.5 text-red-400" aria-hidden /> Off everywhere (kill switch)
                  </>
                ) : platform.configured ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden /> Running
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-amber-400" aria-hidden /> AI key not configured
                  </>
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-950/50 p-3">
              <dt className="text-xs text-slate-500">Model</dt>
              <dd className="mt-1 truncate text-slate-100" title={platform.models.join(" → ")}>
                {platform.models[0] ?? "—"}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-950/50 p-3">
              <dt className="text-xs text-slate-500">Daily token budget</dt>
              <dd className="mt-1 tabular-nums text-slate-100">{num(platform.daily_token_budget)}</dd>
            </div>
            <div className="rounded-xl bg-slate-950/50 p-3">
              <dt className="text-xs text-slate-500">Rate limits</dt>
              <dd className="mt-1 tabular-nums text-slate-100">
                {platform.user_rate_per_minute}/min per user · {platform.tenant_rate_per_hour}/h
              </dd>
            </div>
          </dl>
        </Panel>
      )}

      {!data?.data_as_of ? (
        <Panel>
          <EmptyState icon={Sparkles} title="No assistant usage yet">
            Usage appears here after this tenant asks its first question and the hourly summary runs.
          </EmptyState>
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile label="Questions" value={num(totals.questions)} foot="Last 30 days" />
            <StatTile label="Helpful" value={ratings >= 5 ? pct(totals.feedback_up ?? 0, ratings) : "—"} foot={`${num(ratings)} ratings (shown from 5)`} />
            <StatTile label="Unanswered" value={pct(totals.unanswered ?? 0, classified)} foot="Replies with no usable data" />
            <StatTile label="Tokens" value={num((totals.input_tokens ?? 0) + (totals.output_tokens ?? 0))} foot="Input and output" />
          </div>
          <Panel
            title="Questions per day"
            icon={Sparkles}
            description={data.data_as_of ? `Data as of ${fdatetime(data.data_as_of)} · today is live` : undefined}
          >
            {daily.some((d) => (d.questions ?? 0) > 0) ? (
              <RevenueChart
                labels={daily.map((d) => new Date(d.date).toLocaleDateString("en-KE", { day: "numeric", month: "short" }))}
                series={[{ key: "q", label: "Questions", color: "var(--chart-1, #8b5cf6)", values: daily.map((d) => d.questions ?? 0) }]}
                format={(v) => `${num(v)} questions`}
                caption="Assistant questions per day"
                height={180}
              />
            ) : (
              <EmptyState title="No questions in the last 30 days" />
            )}
          </Panel>
        </>
      )}

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Lock className="h-3.5 w-3.5" aria-hidden />
        Conversation text is never shown here. Reading it would need audited tenant-scope access.
      </p>

      <AlertDialog open={confirmOff} onOpenChange={setConfirmOff}>
        <AlertDialogContent className="border-slate-700 bg-slate-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Turn the assistant off for this tenant?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              Their staff will stop seeing the assistant within a minute. Saved conversations are kept, and you can turn it back on at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-700 bg-transparent text-slate-200">Keep it on</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 text-white hover:bg-red-500" onClick={() => setEnabled(false)}>
              Turn off
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
