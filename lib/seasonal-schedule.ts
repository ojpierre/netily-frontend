// Seasonal (Christmas and New Year) theme schedules. A schedule runs a seasonal theme between two
// local calendar dates (end inclusive, or open-ended); outside that window the user's
// usual theme shows. Dates are local "YYYY-MM-DD" strings so they compare as text and
// follow the device's own midnight.

export interface SeasonalSchedule {
  theme: string
  /** First day the theme shows (local date, inclusive). */
  start: string
  /** Last day the theme shows (local date, inclusive). null = until turned off. */
  end: string | null
  /** Which preset made it, so the picker can show it selected. */
  preset?: SeasonalPresetId
}

/** Which holiday a seasonal theme belongs to; it decides the date presets on offer. */
export type Season = "christmas" | "new-year"

export type SeasonalPresetId =
  | "holiday-season"
  | "december"
  | "christmas-week"
  | "new-year-week"
  | "new-years-eve"
  | "first-week"
  | "open"
  | "custom"
export type ScheduleState = "upcoming" | "active" | "ended"

export const SEASONAL_SCHEDULE_STORAGE_KEY = "netily-seasonal-schedule"

const pad = (n: number) => String(n).padStart(2, "0")

export function toLocalISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Validates a stored value, so a corrupted or old entry is ignored instead of breaking the shell. */
export function parseSchedule(raw: string | null, isSeasonal: (theme: string) => boolean): SeasonalSchedule | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<SeasonalSchedule>
    if (typeof value.theme !== "string" || !isSeasonal(value.theme)) return null
    if (typeof value.start !== "string" || !ISO_DATE.test(value.start)) return null
    if (value.end !== null && (typeof value.end !== "string" || !ISO_DATE.test(value.end))) return null
    if (value.end && value.end < value.start) return null
    return { theme: value.theme, start: value.start, end: value.end ?? null, preset: value.preset }
  } catch {
    return null
  }
}

export function scheduleState(schedule: SeasonalSchedule, today: string): ScheduleState {
  if (today < schedule.start) return "upcoming"
  if (schedule.end && today > schedule.end) return "ended"
  return "active"
}

export interface SeasonalPreset {
  id: Exclude<SeasonalPresetId, "custom">
  label: string
  hint: string
  start: string
  end: string | null
}

/**
 * Presets relative to today. Starts are pulled forward to today once their date has
 * passed, and presets that have already finished are left out.
 * Christmas: the "season" is the coming December; in early January it is still last December's.
 * New Year: the coming 1 January; in January it is the one just past.
 */
export function seasonalPresets(now: Date = new Date(), season: Season = "christmas"): SeasonalPreset[] {
  if (season === "new-year") return newYearPresets(now)
  const today = toLocalISODate(now)
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const seasonYear = month === 1 ? year - 1 : year
  const max = (a: string, b: string) => (a > b ? a : b)

  // Early decorators: in November the holiday season starts the day you pick it
  const holidayStart = month === 11 ? today : max(today, isoDate(seasonYear, 12, 1))

  const presets: SeasonalPreset[] = [
    {
      id: "holiday-season",
      label: "Holiday season",
      hint: "Until 6 January, when the decorations come down",
      start: holidayStart,
      end: isoDate(seasonYear + 1, 1, 6),
    },
    {
      id: "december",
      label: "All of December",
      hint: "Back to normal on New Year's Day",
      start: max(today, isoDate(seasonYear, 12, 1)),
      end: isoDate(seasonYear, 12, 31),
    },
    {
      id: "christmas-week",
      label: "Christmas week",
      hint: "From 20 to 27 December",
      start: max(today, isoDate(seasonYear, 12, 20)),
      end: isoDate(seasonYear, 12, 27),
    },
    {
      id: "open",
      label: "Until I turn it off",
      hint: "Starts today, no end date",
      start: today,
      end: null,
    },
  ]
  return presets.filter((preset) => preset.end === null || preset.end >= today)
}

/** The year being welcomed: next year from February on, this year during January. */
export function newYearFor(now: Date = new Date()): number {
  return now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1
}

function newYearPresets(now: Date): SeasonalPreset[] {
  const today = toLocalISODate(now)
  const year = newYearFor(now)
  const max = (a: string, b: string) => (a > b ? a : b)
  const eveStart = isoDate(year - 1, 12, 29)

  const presets: SeasonalPreset[] = [
    {
      id: "new-year-week",
      label: "New Year week",
      hint: "From 29 December, back to normal after 4 January",
      start: max(today, eveStart),
      end: isoDate(year, 1, 4),
    },
    {
      id: "new-years-eve",
      label: "New Year's Eve and Day",
      hint: "Just the big night and the morning after",
      start: max(today, isoDate(year - 1, 12, 31)),
      end: isoDate(year, 1, 1),
    },
    {
      id: "first-week",
      label: "Through 7 January",
      hint: "Covers the first week back at work",
      start: max(today, eveStart),
      end: isoDate(year, 1, 7),
    },
    {
      id: "open",
      label: "Until I turn it off",
      hint: "Starts today, no end date",
      start: today,
      end: null,
    },
  ]
  return presets.filter((preset) => preset.end === null || preset.end >= today)
}

const DAY_MS = 86_400_000

/** "today", "tomorrow", or "Sat 20 Dec" (with the year when it isn't this year). */
export function formatScheduleDate(iso: string, now: Date = new Date()): string {
  const date = parseISODate(iso)
  const today = parseISODate(toLocalISODate(now))
  const diff = Math.round((date.getTime() - today.getTime()) / DAY_MS)
  if (diff === 0) return "today"
  if (diff === 1) return "tomorrow"
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  })
}

/** Short range for preset chips: "Today – 6 Jan", "20 – 27 Dec", "From today". */
export function formatRange(start: string, end: string | null, now: Date = new Date()): string {
  const today = toLocalISODate(now)
  const short = (iso: string) => parseISODate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
  const from = start === today ? "Today" : short(start)
  if (!end) return start === today ? "From today" : `From ${short(start)}`
  const s = parseISODate(start)
  const e = parseISODate(end)
  if (start !== today && s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} – ${short(end)}`
  }
  return `${from} – ${short(end)}`
}

/**
 * Inline, dependency-free version of the "which theme is showing" rule for the
 * <head> script, so a scheduled theme paints on first frame with no flash.
 */
export const SEASONAL_BOOT_SCRIPT = `
  var __s = null;
  try { __s = JSON.parse(localStorage.getItem('${SEASONAL_SCHEDULE_STORAGE_KEY}') || 'null'); } catch (_) {}
  if (__s && __s.theme && __s.start) {
    var __d = new Date();
    var __t = __d.getFullYear() + '-' + String(__d.getMonth() + 1).padStart(2, '0') + '-' + String(__d.getDate()).padStart(2, '0');
    if (__t >= __s.start && (!__s.end || __t <= __s.end)) colorTheme = __s.theme;
  }
`
