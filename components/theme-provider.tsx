'use client'

import * as React from 'react'
import {
  ThemeProvider as NextThemesProvider,
  type ThemeProviderProps,
} from 'next-themes'
import {
  APPEARANCE_FONT_STORAGE_KEY,
  DEFAULT_APPEARANCE_FONT,
  applyAppearanceFont,
  normalizeAppearanceFont,
  type AppearanceFont,
} from '@/lib/appearance-fonts'
import { safeStorage } from '@/lib/safe-storage'
import {
  SEASONAL_SCHEDULE_STORAGE_KEY,
  parseSchedule,
  scheduleState,
  toLocalISODate,
  type SeasonalSchedule,
} from '@/lib/seasonal-schedule'

export type ColorTheme =
  | 'blue'
  | 'green'
  | 'pink'
  | 'purple'
  | 'black-white'
  | 'pink-purple'
  | 'amber-slate'
  | 'cyan-graphite'
  | 'crimson-ivory'
  | 'sage-noir'
  | 'copper-graphite'
  | 'indigo-mist'
  | 'brutalist-sun'
  | 'brutalist-ink'
  | 'cyber-orchid'
  | 'retro-terminal'
  | 'brutalist-lime'
  | 'aurora-noir'
  | 'coral-graphite'
  | 'fibre-pulse'
  | 'airwave'
  | 'packet-flow'
  | 'evergreen'
  | 'fairy-lights'
  | 'gnome-village'
  | 'sleigh-ride'
  | 'midnight-fireworks'
  | 'confetti-dawn'

interface NetilyThemeContextValue {
  /** The theme showing right now (a scheduled seasonal theme while it runs, otherwise the usual theme). */
  colorTheme: ColorTheme
  /** Picks the usual theme. Picking a non-seasonal theme also ends any seasonal schedule. */
  setColorTheme: (theme: ColorTheme) => void
  /** The usual theme that shows outside a seasonal schedule. */
  baseTheme: ColorTheme
  seasonalSchedule: SeasonalSchedule | null
  /** Starts, changes or (with null) cancels the seasonal schedule. */
  setSeasonalSchedule: (schedule: SeasonalSchedule | null) => void
  /** Local "YYYY-MM-DD", kept current so schedules switch at midnight. */
  today: string
  appearanceFont: AppearanceFont
  setAppearanceFont: (font: AppearanceFont) => void
  /** Motion themes only: freezes the animated background (spinners keep moving). */
  motionPaused: boolean
  setMotionPaused: (paused: boolean) => void
}

const NetilyThemeContext = React.createContext<NetilyThemeContextValue>({
  colorTheme: 'blue',
  setColorTheme: () => {},
  baseTheme: 'blue',
  seasonalSchedule: null,
  setSeasonalSchedule: () => {},
  today: '',
  appearanceFont: DEFAULT_APPEARANCE_FONT,
  setAppearanceFont: () => {},
  motionPaused: false,
  setMotionPaused: () => {},
})

export function useColorTheme() {
  return React.useContext(NetilyThemeContext)
}

export const COLOR_THEMES: { value: ColorTheme; label: string; preview: string }[] = [
  { value: 'blue', label: 'Blue', preview: 'oklch(0.45 0.18 260)' },
  { value: 'green', label: 'Green', preview: 'oklch(0.45 0.18 155)' },
  { value: 'pink', label: 'Pink', preview: 'oklch(0.5 0.2 350)' },
  { value: 'purple', label: 'Purple', preview: 'oklch(0.48 0.2 300)' },
  { value: 'black-white', label: 'Black & White', preview: 'oklch(0.15 0 0)' },
  { value: 'pink-purple', label: 'Pink Purple', preview: 'linear-gradient(135deg,#ec4899,#8b5cf6)' },
  { value: 'amber-slate', label: 'Amber Slate', preview: 'linear-gradient(135deg,#f59e0b,#111827)' },
  { value: 'cyan-graphite', label: 'Cyan Graphite', preview: 'linear-gradient(135deg,#06b6d4,#27272a)' },
  { value: 'crimson-ivory', label: 'Crimson Ivory', preview: 'linear-gradient(135deg,#dc2626,#fafaf9)' },
  { value: 'sage-noir', label: 'Sage Noir', preview: 'linear-gradient(135deg,#6b8f71,#111814)' },
  { value: 'copper-graphite', label: 'Copper Graphite', preview: 'linear-gradient(135deg,#b45309,#1f2937)' },
  { value: 'indigo-mist', label: 'Indigo Mist', preview: 'linear-gradient(135deg,#4f46e5,#eef2ff)' },
  { value: 'brutalist-sun', label: 'Brutalist Sun', preview: 'linear-gradient(135deg,#facc15,#111827)' },
  { value: 'brutalist-ink', label: 'Brutalist Ink', preview: 'linear-gradient(135deg,#ffffff,#111111)' },
  { value: 'cyber-orchid', label: 'Cyber Orchid', preview: 'linear-gradient(135deg,#22d3ee,#d946ef)' },
  { value: 'retro-terminal', label: 'Retro Terminal', preview: 'linear-gradient(135deg,#052e16,#84cc16)' },
  { value: 'brutalist-lime', label: 'Brutalist Lime', preview: 'linear-gradient(135deg,#d9f99d,#111111 55%,#fb7185)' },
  { value: 'aurora-noir', label: 'Aurora Noir', preview: 'linear-gradient(135deg,#0f172a,#14b8a6,#a78bfa)' },
  { value: 'coral-graphite', label: 'Coral Graphite', preview: 'linear-gradient(135deg,#fb7185,#334155,#fef3c7)' },
  { value: 'fibre-pulse', label: 'Fibre Pulse', preview: 'linear-gradient(135deg,#0b1430,#2563eb,#22d3ee)' },
  { value: 'airwave', label: 'Airwave', preview: 'linear-gradient(135deg,#071c1a,#0d9488,#6ee7b7)' },
  { value: 'packet-flow', label: 'Packet Flow', preview: 'linear-gradient(135deg,#1c1210,#ea580c,#fbbf24)' },
  { value: 'evergreen', label: 'Evergreen', preview: 'linear-gradient(135deg,#0f3d2e,#14764a,#cc3336)' },
  { value: 'fairy-lights', label: 'Fairy Lights', preview: 'linear-gradient(135deg,#1a1630,#be2132,#e6ac3d)' },
  { value: 'gnome-village', label: 'Gnome Village', preview: 'linear-gradient(135deg,#f3ece0,#b23a2e,#5f7d5a)' },
  { value: 'sleigh-ride', label: 'Sleigh Ride', preview: 'linear-gradient(135deg,#0c1530,#c8102e,#f2c14e)' },
  { value: 'midnight-fireworks', label: 'Midnight Fireworks', preview: 'linear-gradient(135deg,#0b0f2e,#3b3f99,#e8c66a)' },
  { value: 'confetti-dawn', label: 'Confetti Dawn', preview: 'linear-gradient(135deg,#fff1e6,#e8603c,#1f9e95)' },
]

/**
 * Themes with an animated background, spinner, skeleton and header line.
 * Seasonal ones carry `season` and are shown in their own collection in Settings.
 */
export const MOTION_THEMES: {
  value: ColorTheme
  label: string
  idea: string
  description: string
  spinner: string
  season?: 'christmas' | 'new-year'
}[] = [
  {
    value: 'fibre-pulse',
    label: 'Fibre Pulse',
    idea: 'Light travelling down fibre strands',
    description: 'Pulses of light run along glowing fibre lines behind your work.',
    spinner: 'Light ring',
  },
  {
    value: 'airwave',
    label: 'Airwave',
    idea: 'Radio rings from a hotspot tower',
    description: 'Slow signal rings spread out from two access points.',
    spinner: 'Signal ping',
  },
  {
    value: 'packet-flow',
    label: 'Packet Flow',
    idea: 'Data packets routing across a grid',
    description: 'Packets travel the lanes of a network grid as nodes blink.',
    spinner: 'Signal bars',
  },
  {
    value: 'evergreen',
    label: 'Evergreen',
    idea: 'Snow falling over a pine forest',
    description: 'Soft snow drifts down over a pine treeline. Pine green, cranberry and gold, with a candy-cane line under the header.',
    spinner: 'Snowflake',
    season: 'christmas',
  },
  {
    value: 'fairy-lights',
    label: 'Fairy Lights',
    idea: 'Strings of Christmas lights',
    description: 'Strings of bulbs twinkle across the top of the page, and a light string chases along the header. Glows best in dark mode.',
    spinner: 'Ring of bulbs',
    season: 'christmas',
  },
  {
    value: 'gnome-village',
    label: 'Gnome Village',
    idea: 'Nordic gnomes in the snow',
    description: 'A family of gnomes waddles in the snow, and one keeps peeking out to check on you. Warm wool colours, a knitted stitch band under the header.',
    spinner: 'Rolling yarn ball',
    season: 'christmas',
  },
  {
    value: 'sleigh-ride',
    label: 'Sleigh Ride',
    idea: "Santa's sleigh over the rooftops",
    description: "Santa and his reindeer fly past the moon over snowy rooftops with smoking chimneys, and a trail of gold sparkles runs under the header.",
    spinner: 'Peppermint swirl',
    season: 'christmas',
  },
  {
    value: 'midnight-fireworks',
    label: 'Midnight Fireworks',
    idea: 'Fireworks over the city at midnight',
    description: 'Fireworks bloom in gold, rose and teal over a sleeping city skyline, and a lit fuse burns along the header. Midnight indigo and champagne gold.',
    spinner: 'Sparkler',
    season: 'new-year',
  },
  {
    value: 'confetti-dawn',
    label: 'Confetti Dawn',
    idea: 'The first sunrise of the new year',
    description: 'The first sun of the year rises behind soft hills while confetti tumbles down, and a confetti ribbon runs under the header. Warm coral, gold and teal.',
    spinner: 'Countdown clock',
    season: 'new-year',
  },
]

export function isMotionTheme(theme: string | null | undefined): boolean {
  return MOTION_THEMES.some((item) => item.value === theme)
}

export function isSeasonalTheme(theme: string | null | undefined): boolean {
  return MOTION_THEMES.some((item) => item.value === theme && !!item.season)
}

export function themeLabel(theme: string): string {
  return COLOR_THEMES.find((item) => item.value === theme)?.label ?? theme
}

const MOTION_PAUSED_STORAGE_KEY = 'netily-motion-paused'

function applyMotionPaused(paused: boolean) {
  if (paused) document.documentElement.setAttribute('data-motion', 'paused')
  else document.documentElement.removeAttribute('data-motion')
}

const COLOR_THEME_VALUES = COLOR_THEMES.map((theme) => theme.value)

const COLOR_THEME_STORAGE_KEY = 'netily-color-theme'

function ColorThemeProvider({ children }: { children: React.ReactNode }) {
  const [baseTheme, setBaseTheme] = React.useState<ColorTheme>('blue')
  const [seasonalSchedule, setSeasonalScheduleState] = React.useState<SeasonalSchedule | null>(null)
  const [today, setToday] = React.useState(() => toLocalISODate(new Date()))
  const [appearanceFont, setAppearanceFontState] = React.useState<AppearanceFont>(DEFAULT_APPEARANCE_FONT)
  const [motionPaused, setMotionPausedState] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)

  const scheduleRunning = !!seasonalSchedule && scheduleState(seasonalSchedule, today) === 'active'
  const colorTheme: ColorTheme = scheduleRunning ? (seasonalSchedule!.theme as ColorTheme) : baseTheme

  // Paint whichever theme is showing; this also flips the theme at the schedule's start and end.
  React.useEffect(() => {
    if (mounted) document.documentElement.setAttribute('data-theme', colorTheme)
  }, [colorTheme, mounted])

  // Keep "today" current: a minute tick, plus a check whenever the tab comes back into view.
  React.useEffect(() => {
    const refresh = () => setToday((prev) => {
      const next = toLocalISODate(new Date())
      return next === prev ? prev : next
    })
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  // A finished schedule is cleared, so the usual theme is back for good.
  React.useEffect(() => {
    if (seasonalSchedule && scheduleState(seasonalSchedule, today) === 'ended') {
      setSeasonalScheduleState(null)
      safeStorage.remove(SEASONAL_SCHEDULE_STORAGE_KEY)
    }
  }, [seasonalSchedule, today])

  // Other tabs: follow theme and schedule changes made elsewhere.
  React.useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === COLOR_THEME_STORAGE_KEY && event.newValue && COLOR_THEME_VALUES.includes(event.newValue as ColorTheme)) {
        setBaseTheme(event.newValue as ColorTheme)
      }
      if (event.key === SEASONAL_SCHEDULE_STORAGE_KEY) {
        setSeasonalScheduleState(parseSchedule(event.newValue, isSeasonalTheme))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  React.useEffect(() => {
    setMounted(true)
    // Read from localStorage on mount
    const saved = safeStorage.get(COLOR_THEME_STORAGE_KEY) as ColorTheme | null
    let schedule = parseSchedule(safeStorage.get(SEASONAL_SCHEDULE_STORAGE_KEY), isSeasonalTheme)
    if (saved && COLOR_THEME_VALUES.includes(saved)) {
      if (isSeasonalTheme(saved)) {
        // Saved before schedules existed: keep it on (open-ended) over the default theme
        schedule = schedule ?? { theme: saved, start: toLocalISODate(new Date()), end: null, preset: 'open' }
        safeStorage.set(SEASONAL_SCHEDULE_STORAGE_KEY, JSON.stringify(schedule))
        safeStorage.set(COLOR_THEME_STORAGE_KEY, 'blue')
      } else {
        setBaseTheme(saved)
      }
    }
    setSeasonalScheduleState(schedule)

    const savedPaused = safeStorage.get(MOTION_PAUSED_STORAGE_KEY) === '1'
    setMotionPausedState(savedPaused)
    applyMotionPaused(savedPaused)

    const savedFont = safeStorage.get(APPEARANCE_FONT_STORAGE_KEY)
    setAppearanceFontState(applyAppearanceFont(savedFont))

    let token: string | null = null
    try { token = sessionStorage?.getItem(`adminToken:${window.location.hostname}`) } catch {}
    try { token = token || localStorage?.getItem(`adminToken:${window.location.hostname}`) } catch {}
    try { token = token || sessionStorage?.getItem('adminToken') } catch {}
    try { token = token || localStorage?.getItem('adminToken') } catch {}

    if (token && window.location.pathname.startsWith('/admin')) {
      const knownDomains = ['netily.co.ke']
      const isTenantSubdomain = knownDomains.some(
        (domain) =>
          window.location.hostname.endsWith(`.${domain}`) &&
          window.location.hostname !== `www.${domain}` &&
          window.location.hostname !== `api.${domain}`,
      )
      const apiBase = isTenantSubdomain
        ? `${window.location.protocol}//${window.location.hostname}/api/v1`
        : process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1'
      fetch(`${apiBase}/core/settings/`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((settings) => {
          const font = normalizeAppearanceFont(settings?.appearance_font)
          if (font) {
            setAppearanceFontState(applyAppearanceFont(font))
          }
        })
        .catch(() => {})
    }
  }, [])

  const setSeasonalSchedule = React.useCallback((schedule: SeasonalSchedule | null) => {
    setSeasonalScheduleState(schedule)
    if (schedule) safeStorage.set(SEASONAL_SCHEDULE_STORAGE_KEY, JSON.stringify(schedule))
    else safeStorage.remove(SEASONAL_SCHEDULE_STORAGE_KEY)
  }, [])

  const setColorTheme = React.useCallback((theme: ColorTheme) => {
    if (isSeasonalTheme(theme)) {
      // Seasonal themes always run on a schedule; without one they stay on until changed
      setSeasonalSchedule({ theme, start: toLocalISODate(new Date()), end: null, preset: 'open' })
      return
    }
    setBaseTheme(theme)
    safeStorage.set(COLOR_THEME_STORAGE_KEY, theme)
    setSeasonalSchedule(null)
  }, [setSeasonalSchedule])

  const setAppearanceFont = React.useCallback((font: AppearanceFont) => {
    setAppearanceFontState(applyAppearanceFont(font))
  }, [])

  const setMotionPaused = React.useCallback((paused: boolean) => {
    setMotionPausedState(paused)
    if (paused) safeStorage.set(MOTION_PAUSED_STORAGE_KEY, '1')
    else safeStorage.remove(MOTION_PAUSED_STORAGE_KEY)
    applyMotionPaused(paused)
  }, [])

  // Avoid flash of wrong theme
  if (!mounted) {
    return <>{children}</>
  }

  return (
    <NetilyThemeContext.Provider
      value={{
        colorTheme,
        setColorTheme,
        baseTheme,
        seasonalSchedule,
        setSeasonalSchedule,
        today,
        appearanceFont,
        setAppearanceFont,
        motionPaused,
        setMotionPaused,
      }}
    >
      {children}
    </NetilyThemeContext.Provider>
  )
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <ColorThemeProvider>
        {children}
      </ColorThemeProvider>
    </NextThemesProvider>
  )
}