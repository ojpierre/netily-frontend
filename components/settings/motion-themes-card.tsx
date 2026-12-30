"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarClock, CheckCircle, Gift, Loader2, PartyPopper, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { MotionThemeBackdrop } from "@/components/motion-theme-backdrop"
import { MOTION_THEMES, isMotionTheme, themeLabel, useColorTheme } from "@/components/theme-provider"
import {
  formatRange,
  formatScheduleDate,
  scheduleState,
  seasonalPresets,
  newYearFor,
  type Season,
  type SeasonalPresetId,
  type SeasonalSchedule,
} from "@/lib/seasonal-schedule"

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (!query) return
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener?.("change", update)
    return () => query.removeEventListener?.("change", update)
  }, [])
  return reduced
}

/** Miniature of the admin shell, painted with the theme's own tokens and motion. */
function MotionThemePreview({ value }: { value: (typeof MOTION_THEMES)[number]["value"] }) {
  return (
    <div
      data-theme={value}
      className="relative h-36 overflow-hidden rounded-xl border border-border bg-background"
    >
      <MotionThemeBackdrop theme={value} className="nm-backdrop--contained" />
      <div className="relative z-10 flex h-full gap-2 p-2.5">
        <div className="flex w-12 shrink-0 flex-col gap-1.5 rounded-lg border border-border bg-card/95 p-1.5">
          <span className="nav-active-pill block h-2.5 rounded bg-primary" />
          <span className="block h-2 rounded bg-muted" />
          <span className="block h-2 rounded bg-muted" />
          <span className="block h-2 w-3/4 rounded bg-muted" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="netily-admin-header relative flex h-6 items-center justify-between rounded-md border border-border bg-card/95 px-2">
            <span className="h-1.5 w-10 rounded bg-muted" />
            <span className="h-3 w-3 rounded-full bg-primary/80" />
          </div>
          <div className="mt-auto flex items-center gap-2 rounded-lg border border-border bg-card/95 px-2.5 py-2">
            <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <span data-slot="skeleton" className="block h-1.5 w-4/5 rounded" />
              <span data-slot="skeleton" className="block h-1.5 w-1/2 rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

type MotionThemeItem = (typeof MOTION_THEMES)[number]

const CORE_THEMES = MOTION_THEMES.filter((theme) => !theme.season)
const seasonOf = (theme?: string | null): Season | undefined => MOTION_THEMES.find((t) => t.value === theme)?.season

/** Copy and decoration for each seasonal collection. */
const SEASONS: Record<Season, {
  title: string
  tag: string
  description: (usual: string) => string
  defaultPreset: SeasonalPresetId
  icon: typeof Gift
  /** Decorative strip along the top edge of the card. */
  edge: string
  tint: string
  ink: string
  empty: string
}> = {
  christmas: {
    title: "Christmas Collection",
    tag: "Seasonal",
    description: (usual) => `Dress your dashboard for the holidays. Pick a theme and how long it should run; when it ends, your usual theme (${usual}) comes back on its own.`,
    defaultPreset: "holiday-season",
    icon: Gift,
    // a little garland of bulbs
    edge: "bg-[radial-gradient(circle_at_9px_4px,oklch(0.62_0.22_25)_0_2.5px,transparent_3px),radial-gradient(circle_at_27px_4px,oklch(0.84_0.15_85)_0_2.5px,transparent_3px),radial-gradient(circle_at_45px_4px,oklch(0.64_0.16_150)_0_2.5px,transparent_3px),radial-gradient(circle_at_63px_4px,oklch(0.68_0.15_245)_0_2.5px,transparent_3px)] bg-size-[72px_8px]",
    tint: "bg-[oklch(0.56_0.19_25/0.12)]",
    ink: "text-[oklch(0.52_0.19_25)] dark:text-[oklch(0.7_0.17_25)]",
    empty: "No Christmas theme yet.",
  },
  "new-year": {
    title: "New Year Collection",
    tag: "New",
    description: (usual) => `See the new year in. Pick a theme and the nights it should run; afterwards your usual theme (${usual}) comes back on its own.`,
    defaultPreset: "new-year-week",
    icon: PartyPopper,
    // a strip of confetti: gold, rose, teal and indigo pieces
    edge: "bg-[linear-gradient(90deg,oklch(0.8_0.14_85)_0_10px,transparent_10px_18px,oklch(0.66_0.19_350)_18px_24px,transparent_24px_34px,oklch(0.68_0.12_190)_34px_44px,transparent_44px_52px,oklch(0.5_0.16_275)_52px_58px,transparent_58px_72px)] bg-size-[72px_4px] bg-repeat-x",
    tint: "bg-[oklch(0.6_0.14_85/0.14)]",
    ink: "text-[oklch(0.5_0.12_75)] dark:text-[oklch(0.84_0.13_85)]",
    empty: "No New Year theme yet.",
  },
}

function useChooseTheme(pausedHint: string) {
  const { colorTheme, setColorTheme, motionPaused } = useColorTheme()
  return (value: MotionThemeItem["value"], label: string) => {
    if (value === colorTheme) return
    setColorTheme(value)
    toast.success(motionPaused ? `${label} theme on. ${pausedHint}` : `${label} theme on`)
  }
}

/** Selectable tiles with a live miniature of each theme. */
function ThemeTiles({
  themes,
  label,
  onChoose,
  scheduledTheme,
}: {
  themes: MotionThemeItem[]
  label: string
  onChoose: (value: MotionThemeItem["value"], label: string) => void
  /** A seasonal theme that is booked but hasn't started yet. */
  scheduledTheme?: string | null
}) {
  const { colorTheme } = useColorTheme()
  return (
    <div className={cn("grid grid-cols-1 gap-4", themes.length % 2 === 0 ? "md:grid-cols-2" : "md:grid-cols-3")} role="radiogroup" aria-label={label}>
      {themes.map((theme) => {
        const isActive = colorTheme === theme.value
        const isScheduled = !isActive && scheduledTheme === theme.value
        return (
          <button
            key={theme.value}
            type="button"
            role="radio"
            aria-checked={isActive || isScheduled}
            onClick={() => onChoose(theme.value, theme.label)}
            className={cn(
              "group relative rounded-2xl border-2 p-2 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              isActive
                ? "border-primary bg-primary/5"
                : isScheduled
                  ? "border-dashed border-primary/60 bg-primary/3"
                  : "border-border bg-card hover:border-muted-foreground/40",
            )}
          >
            <MotionThemePreview value={theme.value} />
            <div className="px-1.5 pb-1 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{theme.label}</span>
                {isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    <CheckCircle className="h-3 w-3" />
                    Active
                  </span>
                ) : isScheduled ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <CalendarClock className="h-3 w-3" />
                    Scheduled
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-muted-foreground">{theme.spinner}</span>
                )}
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{theme.description}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}

type PresetChoice = SeasonalPresetId

function StepLabel({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">{n}</span>
      {children}
    </p>
  )
}

export function ChristmasThemesCard() {
  return <SeasonalThemesCard season="christmas" />
}

export function NewYearThemesCard() {
  return <SeasonalThemesCard season="new-year" />
}

/**
 * A seasonal collection (Christmas or New Year): its motion themes, each run on a schedule.
 * The dashboard holds one seasonal schedule at a time, so booking a theme here replaces a
 * theme booked in the other collection.
 */
function SeasonalThemesCard({ season }: { season: Season }) {
  const { baseTheme, seasonalSchedule: anySchedule, setSeasonalSchedule, today, motionPaused } = useColorTheme()
  const cfg = SEASONS[season]
  const themes = useMemo(() => MOTION_THEMES.filter((theme) => theme.season === season), [season])
  // This card manages only its own season's schedule; the other season's booking is shown as a note.
  const seasonalSchedule = anySchedule && seasonOf(anySchedule.theme) === season ? anySchedule : null
  const otherBooking = anySchedule && !seasonalSchedule ? anySchedule : null
  const now = useMemo(() => new Date(`${today}T12:00:00`), [today])
  const presets = useMemo(() => seasonalPresets(now, season), [now, season])
  const presetIds: SeasonalPresetId[] = presets.map((p) => p.id)
  const fallbackPreset: SeasonalPresetId = presetIds.includes(cfg.defaultPreset) ? cfg.defaultPreset : presets[0]?.id ?? "open"

  const savedPreset = seasonalSchedule?.preset
  const [choice, setChoice] = useState<PresetChoice>(() =>
    savedPreset && (savedPreset === "custom" || presetIds.includes(savedPreset)) ? savedPreset : fallbackPreset,
  )
  const [customStart, setCustomStart] = useState(seasonalSchedule?.start ?? today)
  const [customEnd, setCustomEnd] = useState(seasonalSchedule?.end ?? "")

  // Follow schedule changes made elsewhere (another tab, or the schedule finishing)
  useEffect(() => {
    if (!seasonalSchedule?.preset) return
    setChoice(seasonalSchedule.preset)
    if (seasonalSchedule.preset === "custom") {
      setCustomStart(seasonalSchedule.start)
      setCustomEnd(seasonalSchedule.end ?? "")
    }
  }, [seasonalSchedule])

  const usual = themeLabel(baseTheme)
  const pausedNote = motionPaused ? " Background animation is paused; turn it on under Motion Themes." : ""
  const customValid = !!customStart && customStart >= today && (!customEnd || customEnd >= customStart)

  /** The dates the current choice stands for, or null when custom dates are incomplete. */
  const windowFor = (id: PresetChoice): Pick<SeasonalSchedule, "start" | "end"> | null => {
    if (id === "custom") return customValid ? { start: customStart, end: customEnd || null } : null
    const preset = presets.find((p) => p.id === id) ?? presets[0]
    return { start: preset.start, end: preset.end }
  }

  const announce = (schedule: SeasonalSchedule, verb: "on" | "updated") => {
    const name = themeLabel(schedule.theme)
    const until = schedule.end ? ` until ${formatScheduleDate(schedule.end, now)}` : " until you turn it off"
    if (scheduleState(schedule, today) === "upcoming") {
      toast.success(`${name} will switch on ${formatScheduleDate(schedule.start, now)}`)
    } else {
      toast.success(verb === "on" ? `${name} is on${until}.${pausedNote}` : `Schedule updated: ${name} runs${until}`)
    }
  }

  const chooseTheme = (value: MotionThemeItem["value"]) => {
    const dates = windowFor(choice) ?? windowFor(fallbackPreset)!
    if (seasonalSchedule?.theme === value && seasonalSchedule.start === dates.start && seasonalSchedule.end === dates.end) return
    const next: SeasonalSchedule = { theme: value, ...dates, preset: windowFor(choice) ? choice : fallbackPreset }
    setSeasonalSchedule(next)
    announce(next, "on")
  }

  const choosePreset = (id: PresetChoice) => {
    setChoice(id)
    if (!seasonalSchedule || id === "custom") return
    const dates = windowFor(id)
    if (!dates) return
    const next: SeasonalSchedule = { ...seasonalSchedule, ...dates, preset: id }
    setSeasonalSchedule(next)
    announce(next, "updated")
  }

  const applyCustom = () => {
    if (!seasonalSchedule || !customValid) return
    const next: SeasonalSchedule = { ...seasonalSchedule, start: customStart, end: customEnd || null, preset: "custom" }
    setSeasonalSchedule(next)
    announce(next, "updated")
  }

  const turnOff = () => {
    setSeasonalSchedule(null)
    toast.success(`Back to ${usual}`)
  }

  const startNow = () => {
    if (!seasonalSchedule) return
    const next = { ...seasonalSchedule, start: today }
    setSeasonalSchedule(next)
    announce(next, "on")
  }

  const state = seasonalSchedule ? scheduleState(seasonalSchedule, today) : null
  const scheduledName = seasonalSchedule ? themeLabel(seasonalSchedule.theme) : ""
  const pendingWindow = windowFor(choice)

  return (
    <Card className="relative overflow-hidden">
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 top-0", season === "christmas" ? "h-2" : "h-1", cfg.edge)} />
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl", cfg.tint)}>
            <cfg.icon className={cn("h-5 w-5", cfg.ink)} />
          </div>
          <div className="min-w-0">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {cfg.title}
              {season === "new-year" && <span className="font-normal text-muted-foreground">{newYearFor(now)}</span>}
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", cfg.tint, cfg.ink)}>{cfg.tag}</span>
            </CardTitle>
            <CardDescription>{cfg.description(usual)}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <StepLabel n={1}>Choose a theme</StepLabel>
          {otherBooking && (
            <p className="mb-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs leading-5 text-muted-foreground">
              <strong className="font-semibold text-foreground">{themeLabel(otherBooking.theme)}</strong> is booked{otherBooking.end ? ` until ${formatScheduleDate(otherBooking.end, now)}` : ""}. Picking a theme here replaces it.
            </p>
          )}
          <ThemeTiles
            themes={themes}
            label={`${cfg.title} themes`}
            onChoose={(value) => chooseTheme(value)}
            scheduledTheme={state === "upcoming" ? seasonalSchedule?.theme : null}
          />
        </div>

        <div>
          <StepLabel n={2}>Choose when it runs</StepLabel>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={`When the ${season === "christmas" ? "Christmas" : "New Year"} theme runs`}>
            {presets.map((preset) => (
              <PresetOption
                key={preset.id}
                selected={choice === preset.id}
                onSelect={() => choosePreset(preset.id)}
                label={preset.label}
                range={formatRange(preset.start, preset.end, now)}
                hint={preset.hint}
                recommended={preset.id === cfg.defaultPreset}
              />
            ))}
            <PresetOption
              selected={choice === "custom"}
              onSelect={() => choosePreset("custom")}
              label="Custom dates"
              range={choice === "custom" && customValid ? formatRange(customStart, customEnd || null, now) : "Pick a start and end"}
              hint="Any dates you like"
            />
          </div>

          {choice === "custom" && (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3 sm:flex-row sm:items-end">
              <div className="grid flex-1 gap-1.5">
                <Label htmlFor={`${season}-start`} className="text-xs">Starts</Label>
                <Input
                  id={`${season}-start`}
                  type="date"
                  value={customStart}
                  min={today}
                  onChange={(e) => {
                    setCustomStart(e.target.value)
                    if (customEnd && e.target.value > customEnd) setCustomEnd(e.target.value)
                  }}
                />
              </div>
              <div className="grid flex-1 gap-1.5">
                <Label htmlFor={`${season}-end`} className="text-xs">Ends <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <Input id={`${season}-end`} type="date" value={customEnd} min={customStart || today} onChange={(e) => setCustomEnd(e.target.value)} />
              </div>
              {seasonalSchedule ? (
                <Button type="button" onClick={applyCustom} disabled={!customValid} className="sm:w-auto">
                  Apply dates
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground sm:max-w-44 sm:pb-2">Pick a theme above to start it on these dates.</p>
              )}
            </div>
          )}
        </div>

        <div
          aria-live="polite"
          className={cn(
            "flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between",
            state ? "border-primary/30 bg-primary/5" : "border-border bg-muted/40",
          )}
        >
          <div className="flex min-w-0 items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                state === "active" ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary",
              )}
            >
              {state === "active" ? <Sparkles className="h-4 w-4" /> : <CalendarClock className="h-4 w-4" />}
            </span>
            <p className="text-sm leading-6 text-foreground">
              {state === "active" && seasonalSchedule ? (
                <>
                  <strong>{scheduledName}</strong> is on{" "}
                  {seasonalSchedule.end ? (
                    <>until <strong>{formatScheduleDate(seasonalSchedule.end, now)}</strong>, then {usual} comes back.</>
                  ) : (
                    <>until you turn it off.</>
                  )}
                </>
              ) : state === "upcoming" && seasonalSchedule ? (
                <>
                  <strong>{scheduledName}</strong> switches on <strong>{formatScheduleDate(seasonalSchedule.start, now)}</strong>
                  {seasonalSchedule.end ? <> and runs until {formatScheduleDate(seasonalSchedule.end, now)}.</> : <> and stays on until you turn it off.</>}
                  <span className="text-muted-foreground"> Until then you'll see {usual}.</span>
                </>
              ) : (
                <span className="text-muted-foreground">
                  {cfg.empty} Pick one above and it will run{" "}
                  {pendingWindow
                    ? pendingWindow.end
                      ? `from ${formatScheduleDate(pendingWindow.start, now)} until ${formatScheduleDate(pendingWindow.end, now)}`
                      : `from ${formatScheduleDate(pendingWindow.start, now)} until you turn it off`
                    : "on the dates you choose"}
                  .
                </span>
              )}
            </p>
          </div>
          {state && (
            <div className="flex shrink-0 gap-2">
              {state === "upcoming" && (
                <Button type="button" size="sm" onClick={startNow}>
                  Start now
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={turnOff}>
                {state === "active" ? "Turn off now" : "Cancel"}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function PresetOption({
  selected,
  onSelect,
  label,
  range,
  hint,
  recommended,
}: {
  selected: boolean
  onSelect: () => void
  label: string
  range: string
  hint: string
  recommended?: boolean
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-muted-foreground/40",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2",
          selected ? "border-primary" : "border-muted-foreground/40",
        )}
      >
        {selected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold text-foreground">{label}</span>
          {recommended && (
            <span className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold text-primary">Recommended</span>
          )}
        </span>
        <span className={cn("mt-0.5 block text-xs font-medium tabular-nums", selected ? "text-primary" : "text-foreground/80")}>{range}</span>
        <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">{hint}</span>
      </span>
    </button>
  )
}

export function MotionThemesCard() {
  const { colorTheme, motionPaused, setMotionPaused } = useColorTheme()
  const reducedMotion = usePrefersReducedMotion()
  const motionActive = isMotionTheme(colorTheme)
  const choose = useChooseTheme("Background animation is paused; turn it on below.")

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              Motion Themes
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">New</span>
            </CardTitle>
            <CardDescription>
              Themes that move: a living background, their own loading spinners and a highlighted menu. They follow your light or dark mode.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <ThemeTiles themes={CORE_THEMES} label="Motion themes" onChoose={choose} />

        <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <Label htmlFor="motion-background" className="text-sm font-semibold">
              Animate background
            </Label>
            <p className="text-xs leading-5 text-muted-foreground">
              {reducedMotion
                ? "Your device asks for reduced motion, so backgrounds stay still. Spinners still show progress."
                : motionActive
                  ? "Turn off for a still background that keeps the theme's colours. Spinners still show progress."
                  : "Applies when a motion theme is active. Pick one above to see it."}
            </p>
          </div>
          <Switch
            id="motion-background"
            checked={!motionPaused && !reducedMotion}
            disabled={reducedMotion}
            onCheckedChange={(checked) => setMotionPaused(!checked)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
