// Deterministic demo-data helpers shared by demo-tenant.ts and demo-platform.ts.
import type { Audience, Member, PaymentRecord, ScoreFactor } from "./types"

export function makeRng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
  }
}

export function spark(seed: number, base: number, vol: number, drift = 0, n = 12) {
  const r = makeRng(seed)
  const out: number[] = []
  let v = base
  for (let i = 0; i < n; i++) {
    v += (r.next() - 0.5) * vol + drift
    out.push(Math.max(0, Math.round(v * 10) / 10))
  }
  return out
}

export type ArchetypeId =
  | "expired" | "expiring" | "at_risk" | "top" | "new" | "winbacks" | "trial_ending" | "trial_lost" | "healthy"

export interface PlanDef {
  name: string
  cycle: string
  price: number
  monthly: number
  kind: string
}

export interface GenSpec {
  seed: number
  audience: Audience
  idPrefix: string
  archetypes: { id: ArchetypeId; count: number }[]
  firstNames: string[]
  lastNames: string[]
  ispPrefix?: string[]
  ispSuffix?: string[]
  towns: string[]
  plans: PlanDef[]
  trialPlan?: PlanDef
  methods: string[]
}

const TAGS: Record<Audience, Record<string, string[]>> = {
  tenant: {
    expired: ["Paid on time", "Works from home", "Referral", "Streams a lot", "Student", "Gamer"],
    expiring: ["Auto-renews", "Works from home", "Family plan", "Prefers M-Pesa"],
    at_risk: ["Late payer", "Support-heavy", "Slow speeds complaint", "Price sensitive"],
    top: ["VIP", "Referrer", "Works from home", "Business", "Streams a lot"],
    new: ["Onboarding", "Referral", "Installed this month"],
    winbacks: ["Won back", "Responded to SMS", "Got free days"],
    healthy: ["Family plan"],
  },
  platform: {
    expired: ["Owner-operator", "Reseller", "Hotspot-heavy", "Paid on time"],
    expiring: ["Multi-site", "Owner-operator", "Prefers Paybill"],
    at_risk: ["Support-heavy", "Price sensitive", "Quiet owner", "Churn signals"],
    top: ["Multi-site", "Reseller", "Fast growth", "Referrer"],
    new: ["Needs onboarding", "Imported customers", "Referral"],
    winbacks: ["Won back", "Got free days"],
    healthy: ["Owner-operator"],
    trial_ending: ["Trial", "Imported customers", "Asked about pricing"],
    trial_lost: ["Trial", "Never added routers", "Never imported customers"],
  },
}

function phone(r: ReturnType<typeof makeRng>) {
  const p = r.pick(["0712", "0722", "0734", "0745", "0758", "0768", "0711", "0701", "0790", "0113"])
  return `${p} ${r.int(100, 999)} ${r.int(100, 999)}`
}

function rangeFor(id: ArchetypeId, r: ReturnType<typeof makeRng>) {
  switch (id) {
    case "expired": {
      const bucket = r.next()
      const days = bucket < 0.4 ? r.int(1, 7) : bucket < 0.75 ? r.int(8, 30) : r.int(31, 60)
      return { exp: -days, churn: r.int(52, 92), loyal: r.int(18, 52), trend: -r.int(25, 80), tenure: r.int(3, 36) }
    }
    case "expiring":
      return { exp: r.int(0, 7), churn: r.int(24, 58), loyal: r.int(45, 78), trend: r.int(-15, 12), tenure: r.int(2, 40) }
    case "at_risk":
      return { exp: r.int(4, 24), churn: r.int(66, 91), loyal: r.int(25, 55), trend: -r.int(32, 68), tenure: r.int(4, 30) }
    case "top":
      return { exp: r.int(6, 28), churn: r.int(3, 14), loyal: r.int(86, 99), trend: r.int(6, 38), tenure: r.int(20, 64) }
    case "new":
      return { exp: r.int(10, 29), churn: r.int(30, 52), loyal: r.int(40, 62), trend: r.int(5, 40), tenure: 0 }
    case "winbacks":
      return { exp: r.int(8, 28), churn: r.int(28, 48), loyal: r.int(55, 76), trend: r.int(0, 30), tenure: r.int(5, 30) }
    case "trial_ending":
      return { exp: r.int(0, 4), churn: r.int(35, 70), loyal: r.int(30, 60), trend: r.int(0, 30), tenure: 0 }
    case "trial_lost":
      return { exp: -r.int(3, 45), churn: r.int(80, 97), loyal: r.int(5, 25), trend: -r.int(10, 40), tenure: 0 }
    default:
      return { exp: r.int(8, 28), churn: r.int(10, 30), loyal: r.int(60, 85), trend: r.int(-5, 15), tenure: r.int(6, 40) }
  }
}

function factorsFor(id: ArchetypeId, aud: Audience, m: { exp: number; trend: number; tenure: number }, r: ReturnType<typeof makeRng>): ScoreFactor[] {
  const t = aud === "tenant"
  const late = r.int(2, 4)
  const usage = Math.abs(m.trend)
  switch (id) {
    case "expired":
      return [
        { label: `Plan lapsed ${-m.exp} day${-m.exp === 1 ? "" : "s"} ago`, delta: -28 },
        { label: t ? "No usage recorded since expiry" : "No logins since suspension", delta: -22 },
        { label: `Paid on time ${r.int(4, 6)} of last 6 cycles`, delta: 18 },
        { label: `${m.tenure} months with you`, delta: 9 },
      ]
    case "at_risk":
      return [
        { label: t ? `Usage down ${usage}% vs last month` : `Logins down ${usage}% vs last month`, delta: -26 },
        { label: t ? `${late} late payments in 90 days` : `${late} failed payment attempts`, delta: -21 },
        { label: t ? "2 open support tickets" : "Customer base declining", delta: -11 },
        { label: `${m.tenure} months with you`, delta: 8 },
      ]
    case "top":
      return [
        { label: t ? "Top 5% usage this month" : "Customers up this quarter", delta: 24 },
        { label: "Never missed a payment", delta: 22 },
        { label: `${m.tenure} months tenure`, delta: 18 },
        { label: t ? "Referred 2 neighbours" : "Referred another ISP", delta: 9 },
      ]
    case "new":
      return [
        { label: "Joined in the last 30 days", delta: 6 },
        { label: t ? "First payment on time" : "Setup partly complete", delta: 10 },
        { label: "No tenure history yet", delta: -12 },
      ]
    case "winbacks":
      return [
        { label: "Renewed after a comeback offer", delta: 20 },
        { label: "Lapsed once before", delta: -10 },
        { label: `${m.tenure} months with you`, delta: 11 },
      ]
    case "trial_ending":
      return [
        { label: `Trial ends in ${m.exp} day${m.exp === 1 ? "" : "s"}`, delta: -14 },
        { label: "Imported customers", delta: 16 },
        { label: "Has not connected a router", delta: -18 },
      ]
    case "trial_lost":
      return [
        { label: "Trial expired without upgrading", delta: -30 },
        { label: "Never imported customers", delta: -22 },
        { label: "Opened onboarding email once", delta: 6 },
      ]
    case "expiring":
      return [
        { label: `Expires in ${m.exp} day${m.exp === 1 ? "" : "s"}`, delta: -10 },
        { label: "Paid on time 5 of last 6 cycles", delta: 20 },
        { label: `${m.tenure} months with you`, delta: 9 },
      ]
    default:
      return [{ label: "Steady usage and on-time payments", delta: 20 }]
  }
}

export function generateMembers(spec: GenSpec): Member[] {
  const r = makeRng(spec.seed)
  const out: Member[] = []
  const usedNames = new Set<string>()
  let n = 0
  const ranked = [...spec.plans].sort((a, b) => a.monthly - b.monthly)

  for (const arch of spec.archetypes) {
    for (let i = 0; i < arch.count; i++) {
      n += 1
      const b = rangeFor(arch.id, r)
      let person = ""
      do {
        person = `${r.pick(spec.firstNames)} ${r.pick(spec.lastNames)}`
      } while (usedNames.has(person))
      usedNames.add(person)

      let name = person
      let contact: string | undefined
      if (spec.audience === "platform") {
        name = `${r.pick(spec.ispPrefix ?? ["Net"])} ${r.pick(spec.ispSuffix ?? ["Link"])}`
        while (usedNames.has(name)) name = `${r.pick(spec.ispPrefix ?? ["Net"])} ${r.pick(spec.ispSuffix ?? ["Link"])}`
        usedNames.add(name)
        contact = person
      }

      const isTrial = arch.id === "trial_ending" || arch.id === "trial_lost"
      const bigPool = arch.id === "top" ? ranked.slice(Math.floor(ranked.length / 2)) : ranked
      const plan = isTrial && spec.trialPlan ? spec.trialPlan : r.pick(bigPool)
      const tenure = b.tenure
      const monthly = plan.monthly
      const potential = isTrial ? 6500 : monthly
      const ltv = isTrial ? 0 : Math.round(monthly * Math.max(tenure, 0.4) * (0.9 + r.next() * 0.15))
      const lastPaid = isTrial ? null : Math.max(1, 30 - b.exp)
      const kind = isTrial ? "Trial" : plan.kind

      const payments: PaymentRecord[] = []
      if (!isTrial) {
        const count = Math.min(6, Math.max(1, Math.round(tenure) + 1))
        let ago = lastPaid ?? 1
        for (let p = 0; p < count; p++) {
          const status: PaymentRecord["status"] =
            arch.id === "at_risk" && p > 0 && r.chance(0.4) ? (r.chance(0.3) ? "failed" : "late") : "paid"
          payments.push({
            daysAgo: ago,
            amount: plan.price,
            method: r.pick(spec.methods),
            status,
          })
          ago += 30 + r.int(-2, 3)
        }
      }

      const statBase =
        spec.audience === "tenant"
          ? arch.id === "top" ? r.int(220, 640) : arch.id === "at_risk" ? r.int(15, 90) : r.int(40, 260)
          : arch.id === "top" ? r.int(900, 3200) : isTrial ? r.int(0, 40) : r.int(60, 700)

      out.push({
        id: `${spec.idPrefix}-${String(n).padStart(3, "0")}`,
        name,
        contact,
        phone: phone(r),
        email:
          spec.audience === "platform"
            ? `${person.split(" ")[0].toLowerCase()}@${name.toLowerCase().replace(/[^a-z]/g, "")}.co.ke`
            : undefined,
        town: r.pick(spec.towns),
        planName: plan.name,
        planCycle: plan.cycle,
        planPrice: plan.price,
        monthlyValue: potential,
        lifetimeValue: ltv,
        kind,
        expiryDays: b.exp,
        lastPaymentDaysAgo: lastPaid,
        lastPaymentAmount: isTrial ? 0 : plan.price,
        tenureMonths: tenure,
        stat: statBase,
        statTrendPct: b.trend,
        churnRisk: b.churn,
        loyalty: b.loyal,
        tags: [...(TAGS[spec.audience][arch.id] ?? TAGS[spec.audience].healthy)]
          .sort(() => r.next() - 0.5)
          .slice(0, r.int(1, 2)),
        segments: [arch.id === "healthy" ? "" : arch.id].filter(Boolean),
        payments,
        factors: factorsFor(arch.id, spec.audience, b, r),
      })
    }
  }

  // High value = top lifetime spend across the whole base.
  const topLtv = [...out].sort((a, b) => b.lifetimeValue - a.lifetimeValue).slice(0, spec.audience === "tenant" ? 10 : 8)
  for (const m of topLtv) m.segments.push("high_value")

  // Stable but not archetype-grouped order.
  return out.sort(() => r.next() - 0.5)
}
