// Formatting helpers for Netily Wrapped. Numbers arrive raw from the API.

const nf = new Intl.NumberFormat("en-KE")
export const formatInt = (n: number): string => nf.format(Math.round(n))

export interface Parts { value: number; decimals: number; suffix: string }

/** 48_200_000_000_000 -> { value: 48.2, decimals: 1, suffix: " TB" } (decimal units). */
export function bytesParts(bytes: number): Parts {
  const units = ["B", "KB", "MB", "GB", "TB", "PB", "EB"]
  let v = Math.max(0, bytes)
  let i = 0
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++ }
  const decimals = v >= 100 || i === 0 ? 0 : 1
  return { value: Number(v.toFixed(decimals)), decimals, suffix: ` ${units[i]}` }
}

export function formatBytes(bytes: number): string {
  const p = bytesParts(bytes)
  return `${p.value.toFixed(p.decimals)}${p.suffix}`
}

/** 1_900_000 -> { value: 1.9, decimals: 1, suffix: " million" }; below a million stays whole. */
export function compactParts(n: number): Parts {
  const abs = Math.abs(n)
  const scale: [number, string][] = [[1e12, " trillion"], [1e9, " billion"], [1e6, " million"]]
  for (const [limit, suffix] of scale) {
    if (abs >= limit) {
      const v = n / limit
      const decimals = Math.abs(v) >= 100 ? 0 : 1
      return { value: Number(v.toFixed(decimals)), decimals, suffix }
    }
  }
  return { value: Math.round(n), decimals: 0, suffix: "" }
}

export function formatCompact(n: number): string {
  const p = compactParts(n)
  const body = p.suffix ? p.value.toFixed(p.decimals).replace(/\.0$/, "") : nf.format(p.value)
  return `${body}${p.suffix}`
}

/** "KES 4.1M", "KES 12.5K", "KES 950". */
export function formatMoney(value: number, currency = "KES"): string {
  const abs = Math.abs(value)
  const trim = (n: number) => n.toFixed(1).replace(/\.0$/, "")
  if (abs >= 1e9) return `${currency} ${trim(value / 1e9)}B`
  if (abs >= 1e6) return `${currency} ${trim(value / 1e6)}M`
  if (abs >= 1e4) return `${currency} ${trim(value / 1e3)}K`
  return `${currency} ${nf.format(Math.round(value))}`
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

/** Month name from "2026-03" or "2026-03-14" (no timezone shifting). */
export function monthName(value: string | null | undefined): string {
  if (!value) return ""
  const m = /^(\d{4})-(\d{2})/.exec(value)
  return m ? MONTHS[Math.min(11, Math.max(0, Number(m[2]) - 1))] : ""
}

/** "March 2025" from "2025-03-04". */
export function monthYear(value: string | null | undefined): string {
  if (!value) return ""
  const m = /^(\d{4})-(\d{2})/.exec(value)
  return m ? `${monthName(value)} ${m[1]}` : ""
}

/** "Sat 14 Dec · 9 pm" in Africa/Nairobi. */
export function formatMoment(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
  const h24 = Number(get("hour")) % 24
  const minute = get("minute")
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  const period = h24 >= 12 ? "pm" : "am"
  const time = minute === "00" ? `${h12} ${period}` : `${h12}:${minute} ${period}`
  return `${get("weekday")} ${get("day")} ${get("month")} · ${time}`
}

/** Local hour of day (0-23) in Africa/Nairobi. */
export function localHour(iso: string): number {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 21
  const h = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", hour: "numeric", hourCycle: "h23" }).format(d)
  return Number(h) % 24
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return n === 1 ? one : many
}

/** Year being wrapped: this year from February on, last year in January. */
export function defaultWrappedYear(now = new Date()): number {
  return now.getMonth() >= 1 ? now.getFullYear() : now.getFullYear() - 1
}
