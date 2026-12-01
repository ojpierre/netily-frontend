import type { GiftOption, Member, RetentionConfig, Tone } from "./types"

export const kes = (n: number) => `KES ${Math.round(n).toLocaleString("en-KE")}`

export const kesShort = (n: number) => {
  if (n >= 1_000_000) return `KES ${(n / 1_000_000).toFixed(1)}M`
  if (n >= 100_000) return `KES ${Math.round(n / 1000)}K`
  return kes(n)
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("")

export const dayMs = 86_400_000

export const dateFromOffset = (days: number) => new Date(Date.now() + days * dayMs)

export const fmtDay = (d: Date) => d.toLocaleDateString("en-KE", { day: "numeric", month: "short" })

export const fmtOffset = (days: number) => fmtDay(dateFromOffset(days))

export const isoFromOffset = (days: number) => {
  const d = dateFromOffset(days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export const fmtIso = (iso: string) => fmtDay(new Date(`${iso}T12:00:00`))

export const daysUntilIso = (iso: string) =>
  Math.round((new Date(`${iso}T12:00:00`).getTime() - Date.now()) / dayMs)

export const timeAgo = (at: number) => {
  const m = Math.max(0, Math.round((Date.now() - at) / 60000))
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

export const toneClass: Record<Tone, string> = {
  emerald: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  rose: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200",
  sky: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  violet: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
  slate: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200",
}

export const toneText: Record<Tone, string> = {
  emerald: "text-emerald-700 dark:text-emerald-300",
  amber: "text-amber-700 dark:text-amber-300",
  rose: "text-rose-700 dark:text-rose-300",
  sky: "text-sky-700 dark:text-sky-300",
  violet: "text-violet-700 dark:text-violet-300",
  slate: "text-slate-600 dark:text-slate-300",
}

export const toneStroke: Record<Tone, string> = {
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
  sky: "#0ea5e9",
  violet: "#8b5cf6",
  slate: "#64748b",
}

export function firstName(m: Member) {
  return (m.contact ?? m.name).split(/\s+/)[0] || m.name
}

export function expiryLabel(m: Member) {
  if (m.kind === "Trial" && m.expiryDays >= 0) return m.expiryDays === 0 ? "Trial ends today" : `Trial ends in ${m.expiryDays}d`
  if (m.expiryDays < 0) return `Lapsed ${-m.expiryDays}d ago`
  if (m.expiryDays === 0) return "Expires today"
  return `Expires in ${m.expiryDays}d`
}

export function expiryTone(m: Member): Tone {
  if (m.expiryDays < 0) return "rose"
  if (m.expiryDays <= 7) return "amber"
  return "emerald"
}

export function mergeValues(m: Member, cfg: RetentionConfig): Record<string, string> {
  return {
    "{first_name}": firstName(m),
    "{business}": m.name,
    "{plan}": m.planName,
    "{expiry_date}": fmtOffset(m.expiryDays),
    "{paybill}": cfg.paybill,
  }
}

export function renderTemplate(
  body: string,
  m: Member | undefined,
  cfg: RetentionConfig,
  extra: Record<string, string> = {},
) {
  const base: Record<string, string> = m
    ? mergeValues(m, cfg)
    : {
        "{first_name}": "Wanjiru",
        "{business}": "Your ISP",
        "{plan}": "Home 10 Mbps",
        "{expiry_date}": fmtOffset(3),
        "{paybill}": cfg.paybill,
      }
  const all = { ...base, ...extra }
  return body.replace(/\{[a-z_]+\}/g, (t) => all[t] ?? t)
}

export function smsMeta(text: string) {
  // eslint-disable-next-line no-control-regex
  const unicode = /[^\u0000-\u007F]/.test(text)
  const single = unicode ? 70 : 160
  const multi = unicode ? 67 : 153
  const chars = text.length
  const segments = chars === 0 ? 0 : chars <= single ? 1 : Math.ceil(chars / multi)
  return { chars, segments, perSegment: segments <= 1 ? single : multi }
}

export function giftCost(g: GiftOption, amount: number, m: Member) {
  switch (g.cost.type) {
    case "perDayOfPlan":
      return (m.monthlyValue / 30) * amount
    case "percentOfPlan":
      return (m.planPrice * amount) / 100
    case "flat":
      return amount
    case "perUnit":
      return amount * (g.cost.rate ?? 0)
  }
}

export const monthlyHeader = (cfg: RetentionConfig) => (cfg.audience === "platform" ? "MRR" : "Monthly value")

export const perMonth = (cfg: RetentionConfig, n: number) => (cfg.audience === "platform" ? `${kes(n)} MRR` : `${kes(n)}/mo`)

export const csvEscape = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function membersToCsv(rows: Member[], cfg: RetentionConfig) {
  const head = [
    "Name",
    cfg.audience === "platform" ? "Owner" : "Segments",
    "Phone",
    cfg.locationLabel,
    cfg.planLabel,
    "Monthly value",
    "Lifetime value",
    "Expiry (days)",
    "Churn risk",
    "Loyalty",
  ]
  const lines = rows.map((m) =>
    [m.name, m.contact ?? m.segments.join("|"), m.phone, m.town, m.planName, m.monthlyValue, m.lifetimeValue, m.expiryDays, m.churnRisk, m.loyalty]
      .map(csvEscape)
      .join(","),
  )
  return [head.join(","), ...lines].join("\n")
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
