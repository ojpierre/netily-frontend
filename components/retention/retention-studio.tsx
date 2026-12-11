"use client"

import { useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { toast } from "sonner"
import { Megaphone, Plus, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { kesShort, toneClass } from "@/lib/retention/format"
import { useRetentionStore } from "@/lib/retention/use-retention-store"
import type { Member, PeriodDays, RetentionConfig, RetentionDataset } from "@/lib/retention/types"
import { CampaignWizard, CampaignsPanel } from "./campaigns"
import { ChaseBoard } from "./chase-board"
import { ChaseDialog, CustomerPicker } from "./chase-dialogs"
import { DetailSheet } from "./detail-sheet"
import { GiftDialog } from "./gift-dialog"
import { KpiStrip } from "./kpi-strip"
import { MemberList, type BulkAction } from "./member-list"
import { MessageDialog } from "./message-dialog"
import { Icon } from "./parts"
import { PlaybooksPanel } from "./playbooks"
import { SegmentRail, type SegmentStat } from "./segment-rail"
import { HotspotRetentionDashboard } from "./hotspot-retention-dashboard"

type Tab = "segments" | "pipeline" | "campaigns" | "playbooks"

export function RetentionStudio({
  build,
  fallbackConfig,
}: {
  build: () => RetentionDataset
  fallbackConfig: RetentionConfig
}) {
  const store = useRetentionStore(build, fallbackConfig)
  const { config, members, loading, loadError } = store
  const [audience, setAudience] = useState<"pppoe" | "hotspot">("pppoe")
  const [tab, setTab] = useState<Tab>("segments")
  const [period, setPeriod] = useState<PeriodDays>(30)
  const [segmentId, setSegmentId] = useState(config.segments[0].id)
  const [giftTargets, setGiftTargets] = useState<Member[] | null>(null)
  const [msg, setMsg] = useState<{ targets: Member[]; templateId?: string } | null>(null)
  const [chaseTargets, setChaseTargets] = useState<Member[] | null>(null)
  const [picker, setPicker] = useState(false)
  const [wizard, setWizard] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)

  const segment = config.segments.find((s) => s.id === segmentId) ?? config.segments[0]
  const segMembers = useMemo(() => members.filter((m) => m.segments.includes(segment.id)), [members, segment.id])
  const stats: SegmentStat[] = useMemo(
    () =>
      config.segments.map((def) => {
        const rows = members.filter((m) => m.segments.includes(def.id))
        return { def, count: rows.length, value: rows.reduce((s, m) => s + (def.valueBasis === "monthly" ? m.monthlyValue : m.lifetimeValue), 0) }
      }),
    [config.segments, members],
  )
  const activeChase = store.chase.filter((c) => c.status !== "won" && c.status !== "lost")
  const detail = members.find((m) => m.id === detailId) ?? null
  const detailSegment = detail ? config.segments.find((s) => detail.segments.includes(s.id) && s.id !== "high_value") ?? segment : segment

  const onAction = (a: BulkAction, rows: Member[]) => {
    if (a === "gift") setGiftTargets(rows)
    else if (a === "message") setMsg({ targets: rows, templateId: segment.templateId })
    else setChaseTargets(rows)
  }

  const runPlay = () => {
    if (segMembers.length === 0) return toast.info(`No ${config.entityPlural} in this segment right now`)
    if (segment.playCta.startsWith("Add")) setChaseTargets(segMembers)
    else setMsg({ targets: segMembers, templateId: segment.templateId })
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "segments", label: "Segments" },
    { id: "pipeline", label: "Pipeline", count: activeChase.length },
    { id: "campaigns", label: "Campaigns" },
    { id: "playbooks", label: "Playbooks" },
  ]

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-5">
      {/* Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">{config.title}</h1>
            <span className="rounded-full border border-dashed border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              Live tenant data
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground sm:text-base">{config.subtitle}</p>
        </div>
        {audience === "pppoe" && <div className="flex items-center gap-2.5">
          <div role="radiogroup" aria-label="Period" className="inline-flex rounded-lg bg-muted p-1">
            {([30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={period === d}
                onClick={() => setPeriod(d)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  period === d ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {d} days
              </button>
            ))}
          </div>
          <Button onClick={() => setWizard(segment.id)} disabled={loading} className="ml-auto lg:ml-0">
            <Plus className="size-4" /> New campaign
          </Button>
        </div>}
      </header>

      <div role="tablist" aria-label="Retention audience" className="inline-flex rounded-lg bg-muted p-1">
        {([['pppoe', 'PPPoE'], ['hotspot', 'Hotspot']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={audience === id} onClick={() => setAudience(id)}
            className={cn("rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", audience === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {label}
          </button>
        ))}
      </div>

      {audience === "hotspot" ? <HotspotRetentionDashboard /> : <>

      <KpiStrip loading={loading} config={config} members={members} stats={store.dataset?.periodStats[period]} period={period} chaseCount={activeChase.length} />
      {loadError && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">Retention data could not be loaded: {loadError}</div>}

      {/* Tabs */}
      <div role="tablist" aria-label="Retention workspace" className="flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={cn(
              "relative -mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2.5 sm:gap-2 sm:px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {t.count !== undefined && !loading && (
              <span className={cn("rounded-full px-1.5 text-xs tabular-nums", tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{t.count}</span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={`${tab}-${tab === "segments" ? segment.id : ""}`}
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="min-w-0"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        {tab === "segments" && (
          <div className="grid min-w-0 gap-4 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-6">
            <aside className="min-w-0 lg:sticky lg:top-4 lg:self-start">
              <SegmentRail loading={loading} stats={stats} active={segment.id} onSelect={setSegmentId} />
            </aside>
            <section className="min-w-0 space-y-4" aria-label={segment.label}>
              {!loading && (
                <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-sm sm:flex-row sm:items-center">
                  <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", toneClass[segment.tone])}>
                    <Icon name={segment.icon} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <h2 className="text-base font-semibold text-foreground">{segment.label}</h2>
                      <span className="text-sm tabular-nums text-muted-foreground">
                        {segMembers.length} {config.entityPlural} · {kesShort(stats.find((s) => s.def.id === segment.id)?.value ?? 0)} {segment.valueNote}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{segment.why}</p>
                    <p className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-foreground">
                      <Zap className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
                      {segment.play}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2 sm:w-44 sm:flex-col">
                    <Button size="sm" onClick={runPlay} className="flex-1 sm:flex-none">{segment.playCta}</Button>
                    <Button size="sm" variant="outline" onClick={() => setWizard(segment.id)} className="flex-1 sm:flex-none">
                      <Megaphone className="size-4" /> Campaign
                    </Button>
                  </div>
                </div>
              )}
              <MemberList
                key={segment.id}
                loading={loading}
                config={config}
                segment={segment}
                members={segMembers}
                chaseIds={store.chaseMemberIds}
                onOpen={(m) => setDetailId(m.id)}
                onAction={onAction}
              />
            </section>
          </div>
        )}

        {tab === "pipeline" && (
          <ChaseBoard
            loading={loading}
            config={config}
            items={store.chase}
            members={members}
            onMove={store.moveChase}
            onLog={store.logNote}
            onRemove={store.removeChase}
            onAdd={() => setPicker(true)}
            onOpen={(m) => setDetailId(m.id)}
          />
        )}

        {tab === "campaigns" && <CampaignsPanel loading={loading} config={config} campaigns={store.campaigns} onNew={() => setWizard(segment.id)} />}

        {tab === "playbooks" && <PlaybooksPanel loading={loading} config={config} playbooks={store.playbooks} onToggle={store.togglePlaybook} />}
      </motion.div>
      </AnimatePresence>

      </>}

      {/* Overlays */}
      {audience === "pppoe" && <>
      <DetailSheet
        member={detail}
        config={config}
        scoreKind={detailSegment.scoreKind}
        chaseItem={store.chase.find((c) => c.memberId === detailId && c.status !== "won" && c.status !== "lost")}
        activity={store.activity}
        onClose={() => setDetailId(null)}
        onGift={(m) => setGiftTargets([m])}
        onMessage={(m) => setMsg({ targets: [m], templateId: detailSegment.templateId })}
        onChase={(m) => setChaseTargets([m])}
        onNote={store.addNote}
      />

      {giftTargets && (
        <GiftDialog config={config} targets={giftTargets} onClose={() => setGiftTargets(null)} onConfirm={(input) => store.gift(giftTargets.map((m) => m.id), input)} />
      )}
      {msg && (
        <MessageDialog config={config} targets={msg.targets} initialTemplateId={msg.templateId} onClose={() => setMsg(null)} onConfirm={(input) => store.message(msg.targets.map((m) => m.id), input)} />
      )}
      {chaseTargets && (
        <ChaseDialog config={config} targets={chaseTargets} onClose={() => setChaseTargets(null)} onConfirm={(input) => store.addToChase(chaseTargets.map((m) => m.id), input)} />
      )}
      {picker && (
        <CustomerPicker
          config={config}
          members={members}
          chaseIds={store.chaseMemberIds}
          onClose={() => setPicker(false)}
          onPick={(rows) => { setPicker(false); setChaseTargets(rows) }}
        />
      )}
      {wizard && (
        <CampaignWizard
          config={config}
          members={members}
          initialSegmentId={wizard}
          onClose={() => { setWizard(null); }}
          onLaunch={async (d) => { const c = await store.createCampaign(d); setTab("campaigns"); return c }}
        />
      )}
      </>}
    </div>
  )
}
