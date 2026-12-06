"use client"

// Client state for the Retention Studio. Every mutator is async and returns a
// small result object, so swapping the internals for real API calls later
// (POST /retention/gifts, /messages, /chase ...) does not touch the UI.
import { useCallback, useEffect, useMemo, useState } from "react"
import { giftCost, kes, renderTemplate, smsMeta } from "./format"
import { retentionRequest } from "./api"
import type {
  ActivityEntry,
  Campaign,
  CampaignDraft,
  ChaseInput,
  ChaseItem,
  ChaseStatus,
  GiftInput,
  Member,
  MessageInput,
  Playbook,
  RetentionConfig,
  RetentionDataset,
} from "./types"

let uid = 0
const nid = (p: string) => `${p}-${Date.now().toString(36)}-${++uid}`
const emptyStats = () => ({ retentionRate: 0, retentionDelta: 0, winbacks: 0, recovered: 0, sparkRetention: [], sparkAtRisk: [], sparkExpired: [], sparkWinbacks: [], sparkChase: [] })

export interface RetentionStore {
  loading: boolean
  loadError: string | null
  config: RetentionConfig
  members: Member[]
  chase: ChaseItem[]
  campaigns: Campaign[]
  playbooks: Playbook[]
  activity: ActivityEntry[]
  dataset: RetentionDataset | null
  me: string
  chaseMemberIds: Set<string>
  gift: (ids: string[], input: GiftInput) => Promise<{ count: number; cost: number }>
  message: (ids: string[], input: MessageInput) => Promise<{ count: number; cost: number; scheduled: boolean }>
  addToChase: (ids: string[], input: ChaseInput) => Promise<{ added: number; skipped: number }>
  moveChase: (chaseId: string, status: ChaseStatus) => Promise<void>
  logNote: (chaseId: string, text: string) => Promise<void>
  addNote: (memberId: string, text: string) => Promise<void>
  removeChase: (chaseId: string) => Promise<void>
  togglePlaybook: (id: string, enabled: boolean) => Promise<void>
  createCampaign: (draft: CampaignDraft) => Promise<Campaign>
}

export function useRetentionStore(build: () => RetentionDataset, fallbackConfig: RetentionConfig, delayMs = 700): RetentionStore {
  const [dataset, setDataset] = useState<RetentionDataset | null>(null)
  const [chase, setChase] = useState<ChaseItem[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [playbooks, setPlaybooks] = useState<Playbook[]>([])
  const [activity, setActivity] = useState<ActivityEntry[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    retentionRequest<Omit<RetentionDataset, "config"> & { staff: RetentionConfig["staff"] }>("dataset/")
      .then((data) => {
        if (cancelled) return
        const d = { ...data, config: { ...fallbackConfig, staff: data.staff } } as RetentionDataset
        setLoadError(null); setDataset(d); setChase(d.chase); setCampaigns(d.campaigns); setPlaybooks(d.playbooks); setActivity(d.activity)
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(error instanceof Error ? error.message : "Could not load retention data.")
        setDataset({ config: fallbackConfig, members: [], chase: [], campaigns: [], playbooks: [], activity: [], periodStats: { 30: emptyStats(), 90: emptyStats() } })
      })
    return () => { cancelled = true }
  }, [fallbackConfig])

  const members = useMemo(() => dataset?.members ?? [], [dataset])
  const config = dataset?.config ?? fallbackConfig
  const me = config.staff?.[0]?.name ?? "You"
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const log = useCallback(
    (entries: Omit<ActivityEntry, "id" | "at" | "by">[]) =>
      setActivity((prev) => [...entries.map((e) => ({ ...e, id: nid("act"), at: Date.now(), by: me })), ...prev]),
    [me],
  )

  const gift: RetentionStore["gift"] = useCallback(
    async (ids, input) => {
      const g = config.gifts.find((x) => x.id === input.giftId)
      if (!g) return { count: 0, cost: 0 }
      let cost = 0
      for (const id of ids) {
        const m = byId.get(id)
        if (m) cost += giftCost(g, input.amount, m)
      }
      const applied = await retentionRequest<{ count: number }>("gifts/", { method: "POST", body: JSON.stringify({ memberIds: ids, giftId: input.giftId, amount: input.amount, note: input.note, notify: input.notify }) })
      log(ids.map((id) => ({ memberId: id, kind: "gift", text: `${g.phrase(input.amount)} applied${input.note ? ` ("${input.note}")` : ""}` })))
      return { count: applied.count, cost }
    },
    [byId, config.gifts, log],
  )

  const message: RetentionStore["message"] = useCallback(
    async (ids, input) => {
      let cost = 0
      for (const id of ids) {
        const m = byId.get(id)
        const text = renderTemplate(input.body, m, config)
        if (input.channel === "sms") cost += smsMeta(text).segments * config.smsCostKes
      }
      const scheduled = !!input.scheduleAt
      if (scheduled) throw new Error("Scheduled messages are not enabled in Retention Hub yet. Send now or create a campaign.")
      const result = await retentionRequest<{ count: number; failed: number; cost: number; sentMemberIds: string[] }>("messages/", { method: "POST", body: JSON.stringify({
        channel: input.channel, subject: input.subject, messages: ids.map((memberId) => ({ memberId, body: renderTemplate(input.body, byId.get(memberId), config) })),
      }) })
      log(
        result.sentMemberIds.map((id) => ({
          memberId: id,
          kind: input.channel,
          text: `${scheduled ? "Scheduled" : "Sent"} ${input.channel.toUpperCase()}: "${renderTemplate(input.body, byId.get(id), config).slice(0, 80)}..."`,
        })),
      )
      return { count: result.count, cost: input.channel === "sms" ? result.cost : cost, scheduled }
    },
    [byId, config, log],
  )

  const addToChase: RetentionStore["addToChase"] = useCallback(
    async (ids, input) => {
      const result = await retentionRequest<{ added: number; skipped: number; items: ChaseItem[] }>("chase/", { method: "POST", body: JSON.stringify({ memberIds: ids, ...input }) })
      setChase((prev) => [...result.items, ...prev])
      return { added: result.added, skipped: result.skipped }
    },
    [],
  )

  const moveChase: RetentionStore["moveChase"] = useCallback(
    async (chaseId, status) => {
      await retentionRequest(`chase/${chaseId}/`, { method: "PATCH", body: JSON.stringify({ status }) })
      setChase((prev) =>
        prev.map((c) =>
          c.id === chaseId
            ? {
                ...c,
                status,
                lastTouchAt: Date.now(),
                log: [...c.log, { at: Date.now(), text: `Moved to ${status}`, by: me }],
              }
            : c,
        ),
      )
    },
    [me],
  )

  const logNote: RetentionStore["logNote"] = useCallback(
    async (chaseId, text) => {
      await retentionRequest(`chase/${chaseId}/`, { method: "PATCH", body: JSON.stringify({ note: text }) })
      const item = chase.find((c) => c.id === chaseId)
      setChase((prev) =>
        prev.map((c) => (c.id === chaseId ? { ...c, lastTouchAt: Date.now(), log: [...c.log, { at: Date.now(), text, by: me }] } : c)),
      )
      if (item) log([{ memberId: item.memberId, kind: "note", text }])
    },
    [chase, log, me],
  )

  const addNote: RetentionStore["addNote"] = useCallback(async (memberId, text) => {
    await retentionRequest("activity/", { method: "POST", body: JSON.stringify({ memberIds: [memberId], kind: "note", text }) })
    log([{ memberId, kind: "note", text }])
  }, [log])

  const removeChase: RetentionStore["removeChase"] = useCallback(async (chaseId) => {
    await retentionRequest(`chase/${chaseId}/`, { method: "DELETE" })
    setChase((prev) => prev.filter((c) => c.id !== chaseId))
  }, [])

  const togglePlaybook: RetentionStore["togglePlaybook"] = useCallback(async (id, enabled) => {
    await retentionRequest(`playbooks/${id}/`, { method: "PATCH", body: JSON.stringify({ enabled }) })
    setPlaybooks((prev) => prev.map((p) => (p.id === id ? { ...p, enabled } : p)))
  }, [])

  const createCampaign: RetentionStore["createCampaign"] = useCallback(
    async (d) => {
      const g = config.gifts.find((x) => x.id === d.giftId)
      const c: Campaign = await retentionRequest("campaigns/", { method: "POST", body: JSON.stringify({
        name: d.name, segmentId: d.segmentId, channel: d.channel, offer: g ? g.phrase(d.giftAmount) : "None", body: d.body,
        scheduleAt: d.scheduleAt, audience: d.audience, cost: d.estCost + d.revenueCost,
      }) })
      setCampaigns((prev) => [c, ...prev])
      return c
    },
    [config.gifts],
  )

  const chaseMemberIds = useMemo(
    () => new Set(chase.filter((c) => c.status !== "won" && c.status !== "lost").map((c) => c.memberId)),
    [chase],
  )

  return {
    loading: !dataset,
    loadError,
    config,
    members,
    chase,
    campaigns,
    playbooks,
    activity,
    dataset,
    me,
    chaseMemberIds,
    gift,
    message,
    addToChase,
    moveChase,
    logNote,
    addNote,
    removeChase,
    togglePlaybook,
    createCampaign,
  }
}

export const formatKes = kes
