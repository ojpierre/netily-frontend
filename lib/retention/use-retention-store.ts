"use client"

// Client state for the Retention Studio. Every mutator is async and returns a
// small result object, so swapping the internals for real API calls later
// (POST /retention/gifts, /messages, /chase ...) does not touch the UI.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { giftCost, kes, renderTemplate, smsMeta } from "./format"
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

export interface RetentionStore {
  loading: boolean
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
  const buildRef = useRef(build)

  useEffect(() => {
    const t = setTimeout(() => {
      const d = buildRef.current()
      setDataset(d)
      setChase(d.chase)
      setCampaigns(d.campaigns)
      setPlaybooks(d.playbooks)
      setActivity(d.activity)
    }, delayMs)
    return () => clearTimeout(t)
  }, [delayMs])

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
      log(ids.map((id) => ({ memberId: id, kind: "gift", text: `Gifted ${g.phrase(input.amount)}${input.note ? ` ("${input.note}")` : ""}` })))
      return { count: ids.length, cost }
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
      log(
        ids.map((id) => ({
          memberId: id,
          kind: input.channel,
          text: `${scheduled ? "Scheduled" : "Sent"} ${input.channel.toUpperCase()}: "${renderTemplate(input.body, byId.get(id), config).slice(0, 80)}..."`,
        })),
      )
      return { count: ids.length, cost, scheduled }
    },
    [byId, config, log],
  )

  const addToChase: RetentionStore["addToChase"] = useCallback(
    async (ids, input) => {
      const existing = new Set(chase.filter((c) => c.status !== "won" && c.status !== "lost").map((c) => c.memberId))
      const fresh = ids.filter((id) => !existing.has(id) && byId.has(id))
      const items: ChaseItem[] = fresh.map((id) => ({
        id: nid("ch"),
        memberId: id,
        status: "todo",
        goal: input.goal,
        ownerId: input.ownerId,
        due: input.due,
        note: input.note,
        value: byId.get(id)!.monthlyValue,
        lastTouchAt: null,
        log: [],
      }))
      setChase((prev) => [...items, ...prev])
      log(fresh.map((id) => ({ memberId: id, kind: "chase", text: `Added to ${config.chaseTitle.toLowerCase()}${input.note ? `: ${input.note}` : ""}` })))
      return { added: fresh.length, skipped: ids.length - fresh.length }
    },
    [byId, chase, config.chaseTitle, log],
  )

  const moveChase: RetentionStore["moveChase"] = useCallback(
    async (chaseId, status) => {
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
      const item = chase.find((c) => c.id === chaseId)
      setChase((prev) =>
        prev.map((c) => (c.id === chaseId ? { ...c, lastTouchAt: Date.now(), log: [...c.log, { at: Date.now(), text, by: me }] } : c)),
      )
      if (item) log([{ memberId: item.memberId, kind: "note", text }])
    },
    [chase, log, me],
  )

  const addNote: RetentionStore["addNote"] = useCallback(async (memberId, text) => log([{ memberId, kind: "note", text }]), [log])

  const removeChase: RetentionStore["removeChase"] = useCallback(async (chaseId) => {
    setChase((prev) => prev.filter((c) => c.id !== chaseId))
  }, [])

  const togglePlaybook: RetentionStore["togglePlaybook"] = useCallback(async (id, enabled) => {
    setPlaybooks((prev) => prev.map((p) => (p.id === id ? { ...p, enabled } : p)))
  }, [])

  const createCampaign: RetentionStore["createCampaign"] = useCallback(
    async (d) => {
      const g = config.gifts.find((x) => x.id === d.giftId)
      const c: Campaign = {
        id: nid("cmp"),
        name: d.name,
        segmentId: d.segmentId,
        channel: d.channel,
        offer: g ? g.phrase(d.giftAmount) : "None",
        status: d.scheduleAt ? "scheduled" : "running",
        sent: d.scheduleAt ? 0 : d.audience,
        responded: 0,
        renewed: 0,
        recovered: 0,
        cost: d.estCost + d.revenueCost,
        startedDaysAgo: d.scheduleAt ? -Math.max(1, Math.round((d.scheduleAt - Date.now()) / 86_400_000)) : 0,
      }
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
