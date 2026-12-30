"use client"

// PPPoE Captive Portal: pick the look of the customer portal (login, dashboard, invoices...)
// that this ISP's PPPoE subscribers use. The choice is stored per tenant.
// A holiday theme (Christmas or New Year) can be booked for dates; outside them the everyday theme shows.

import { useEffect, useMemo, useState } from "react"
import { CalendarClock, Check, ExternalLink, Gift, LayoutTemplate, Loader2, Moon, PartyPopper, Save, Sun, X } from "lucide-react"
import { toast } from "sonner"
import { adminApi, type CustomerPortalThemeSetting } from "@/lib/admin-api"
import { safeStorage } from "@/lib/safe-storage"
import {
  DEFAULT_PORTAL_THEME,
  PORTAL_THEMES,
  PORTAL_THEME_STORAGE_KEY,
  getPortalTheme,
  normalizePortalTheme,
  type PortalTheme,
  type PortalThemeId,
  type PortalThemeMode,
} from "@/lib/customer-portal-themes"
import { PortalThemeStyles } from "@/components/customer-portal/portal-theme-provider"
import { PortalThemePreview } from "@/components/customer-portal/portal-theme-preview"
import {
  HolidaySchedulePicker,
  defaultHolidayWindow,
  holidayWindowState,
  type HolidayWindow,
} from "@/components/settings/holiday-schedule-picker"
import { formatRange } from "@/lib/seasonal-schedule"
import type { Season, SeasonalPresetId } from "@/lib/seasonal-schedule"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Holiday = { theme: PortalThemeId; window: HolidayWindow } | null

const EVERYDAY = PORTAL_THEMES.filter((t) => !t.season)
const seasonOfTheme = (t: PortalTheme): Season => (t.season === "New Year" ? "new-year" : "christmas")
const seasonOfId = (id: PortalThemeId): Season => seasonOfTheme(getPortalTheme(id))
const HOLIDAY_GROUPS: { season: Season; label: string; themes: PortalTheme[] }[] = [
  { season: "new-year", label: "New Year", themes: PORTAL_THEMES.filter((t) => t.season === "New Year") },
  { season: "christmas", label: "Christmas", themes: PORTAL_THEMES.filter((t) => t.season === "Christmas") },
]

function holidayFromSetting(s: CustomerPortalThemeSetting): Holiday {
  if (!s.customer_portal_holiday_theme || !s.customer_portal_holiday_start) return null
  return {
    theme: normalizePortalTheme(s.customer_portal_holiday_theme),
    window: {
      preset: (s.customer_portal_holiday_preset || "custom") as SeasonalPresetId,
      start: s.customer_portal_holiday_start,
      end: s.customer_portal_holiday_end,
    },
  }
}

const sameHoliday = (a: Holiday, b: Holiday) => JSON.stringify(a) === JSON.stringify(b)

export default function PppoePortalPage() {
  const [savedRegular, setSavedRegular] = useState<PortalThemeId>(DEFAULT_PORTAL_THEME)
  const [regular, setRegular] = useState<PortalThemeId>(DEFAULT_PORTAL_THEME)
  const [savedHoliday, setSavedHoliday] = useState<Holiday>(null)
  const [holiday, setHoliday] = useState<Holiday>(null)
  const [previewId, setPreviewId] = useState<PortalThemeId>(DEFAULT_PORTAL_THEME)
  const [mode, setMode] = useState<PortalThemeMode>("light")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  const apply = (s: CustomerPortalThemeSetting) => {
    const id = normalizePortalTheme(s.customer_portal_theme)
    const h = holidayFromSetting(s)
    setSavedRegular(id)
    setRegular(id)
    setSavedHoliday(h)
    setHoliday(h)
    return { id, h }
  }

  useEffect(() => {
    let active = true
    adminApi
      .getCustomerPortalTheme()
      .then((res) => {
        if (!active) return
        const { id, h } = apply(res)
        setPreviewId(h && holidayWindowState(h.window) === "active" ? h.theme : id)
      })
      .catch(() => {
        if (!active) return
        setLoadFailed(true)
        toast.error("Couldn't load the current portal theme")
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const dirty = regular !== savedRegular || !sameHoliday(holiday, savedHoliday)
  const previewTheme = useMemo(() => getPortalTheme(previewId), [previewId])
  const forced = previewTheme.forcedMode
  const previewMode: PortalThemeMode = forced || mode

  // What customers see today with the SAVED settings
  const liveId: PortalThemeId =
    savedHoliday && holidayWindowState(savedHoliday.window) === "active" ? savedHoliday.theme : savedRegular

  const handleSave = async () => {
    if (!dirty || saving) return
    if (holiday && holiday.window.end && holiday.window.end < holiday.window.start) {
      toast.error("The holiday theme ends before it starts. Check the dates.")
      return
    }
    setSaving(true)
    try {
      const res = await adminApi.updateCustomerPortalTheme({
        customer_portal_theme: regular,
        customer_portal_holiday_theme: holiday?.theme ?? "",
        customer_portal_holiday_start: holiday?.window.start ?? null,
        customer_portal_holiday_end: holiday?.window.end ?? null,
        customer_portal_holiday_preset: holiday?.window.preset ?? "",
      })
      const { id, h } = apply(res)
      const showing = h && holidayWindowState(h.window) === "active" ? h.theme : id
      safeStorage.set(PORTAL_THEME_STORAGE_KEY, showing)
      toast.success(
        h && holidayWindowState(h.window) === "upcoming"
          ? `${getPortalTheme(h.theme).name} is booked. ${getPortalTheme(id).name} shows until then.`
          : `${getPortalTheme(showing).name} is now live on your customer portal`,
      )
    } catch (err: any) {
      toast.error(err?.message || "Failed to save the portal theme")
    } finally {
      setSaving(false)
    }
  }

  const pickHoliday = (id: PortalThemeId) => {
    const season = seasonOfId(id)
    // Keep the chosen dates when switching within a season; a new season starts from its own presets
    setHoliday((h) => ({
      theme: id,
      window: h && seasonOfId(h.theme) === season ? h.window : defaultHolidayWindow(new Date(), season),
    }))
    setPreviewId(id)
  }

  const saveButton = (
    <Button onClick={handleSave} disabled={!dirty || saving || loading} className="w-full sm:w-auto">
      {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
      {saving ? "Saving…" : dirty ? "Save changes" : "No changes"}
    </Button>
  )

  return (
    <div className="space-y-6">
      <PortalThemeStyles />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <LayoutTemplate className="h-6 w-6 text-primary" />
            PPPoE Captive Portal
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Choose how your customer portal looks for PPPoE subscribers: the login page, dashboard, invoices, payments and
            everything else they see. Changes apply to all your customers as soon as you save.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <a href="/customer/login" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" />
              Open customer portal
            </a>
          </Button>
          {saveButton}
        </div>
      </div>

      {loadFailed && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          We couldn&apos;t read your saved theme, so Classic is shown. You can still pick and save a theme.
        </p>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-8">
          {/* Everyday themes */}
          <section aria-labelledby="everyday-heading" className="space-y-3">
            <div>
              <h2 id="everyday-heading" className="text-base font-semibold">Everyday theme</h2>
              <p className="text-sm text-muted-foreground">Your portal&apos;s regular look, all year round.</p>
            </div>
            <div role="radiogroup" aria-label="Everyday themes" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {EVERYDAY.map((theme) => {
                const isSelected = theme.id === regular
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => { setRegular(theme.id); setPreviewId(theme.id) }}
                    disabled={loading}
                    className={cn(
                      "group flex flex-col gap-2.5 rounded-xl border bg-card p-2.5 text-left shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60",
                      isSelected ? "border-primary ring-2 ring-primary/20 shadow-md" : "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                    )}
                  >
                    <div className="relative">
                      <PortalThemePreview themeId={theme.id} mode={theme.forcedMode || mode} size="sm" />
                      {isSelected && (
                        <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2 px-1 pb-1">
                      <div className="min-w-0">
                        <p className="font-semibold">{theme.name}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{theme.description}</p>
                      </div>
                      {theme.id === liveId && (
                        <Badge variant="outline" className="shrink-0 border-emerald-500/40 text-emerald-700 dark:text-emerald-300">Live</Badge>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Holiday collection: New Year and Christmas, one booking at a time */}
          <section aria-labelledby="holiday-heading" className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[oklch(0.6_0.14_85/0.14)]">
                  <PartyPopper className="h-5 w-5 text-[oklch(0.5_0.12_75)] dark:text-[oklch(0.84_0.13_85)]" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="holiday-heading" className="text-base font-semibold">Holiday themes</h2>
                  <p className="text-sm text-muted-foreground">
                    Book a New Year or Christmas theme for dates. {getPortalTheme(regular).name} comes back by itself afterwards.
                  </p>
                </div>
              </div>
              {holiday && (
                <Button variant="outline" size="sm" onClick={() => { setHoliday(null); setPreviewId(regular) }}>
                  <X className="mr-1.5 h-3.5 w-3.5" /> Remove
                </Button>
              )}
            </div>

            {HOLIDAY_GROUPS.map((group) => (
              <div key={group.season} className="mt-4">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.season === "new-year" ? <PartyPopper className="h-3.5 w-3.5" aria-hidden="true" /> : <Gift className="h-3.5 w-3.5" aria-hidden="true" />}
                  {group.label}
                </p>
                <div role="radiogroup" aria-label={`${group.label} themes`} className="grid grid-cols-2 gap-3 lg:max-w-xl">
                  {group.themes.map((theme) => {
                    const isSelected = holiday?.theme === theme.id
                    const state = isSelected && holiday ? holidayWindowState(holiday.window) : null
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => pickHoliday(theme.id)}
                        disabled={loading}
                        className={cn(
                          "flex flex-col gap-2 rounded-xl border-2 p-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                          isSelected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40",
                        )}
                      >
                        <PortalThemePreview themeId={theme.id} mode={theme.forcedMode || mode} size="sm" />
                        <span className="flex items-center justify-between gap-2 px-0.5">
                          <span className="text-sm font-semibold">{theme.name}</span>
                          {state === "active" ? (
                            <span className="rounded-full bg-primary px-1.5 py-px text-[10px] font-bold text-primary-foreground">On</span>
                          ) : state === "upcoming" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 px-1.5 py-px text-[10px] font-semibold text-primary">
                              <CalendarClock className="h-3 w-3" /> Booked
                            </span>
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {holiday ? (
              <div className="mt-5">
                <p className="mb-2 text-sm font-semibold">When should {getPortalTheme(holiday.theme).name} show?</p>
                <HolidaySchedulePicker
                  value={holiday.window}
                  onChange={(w) => setHoliday({ ...holiday, window: w })}
                  holidayName={getPortalTheme(holiday.theme).name}
                  regularName={getPortalTheme(regular).name}
                  season={seasonOfId(holiday.theme)}
                />
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted-foreground">Tap a theme to book it, then choose the dates. One holiday theme can be booked at a time.</p>
            )}
          </section>
        </div>

        {/* Live preview */}
        <Card className="xl:sticky xl:top-20">
          <CardHeader className="gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {previewTheme.name}
                  {dirty && <Badge variant="secondary">Unsaved</Badge>}
                </CardTitle>
                <CardDescription className="mt-1">Preview of the customer dashboard.</CardDescription>
              </div>
              <div role="group" aria-label="Preview mode" className="flex shrink-0 rounded-lg border p-0.5">
                {(["light", "dark"] as const).map((m) => {
                  const Icon = m === "light" ? Sun : Moon
                  const active = previewMode === m
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      disabled={!!forced && forced !== m}
                      onClick={() => setMode(m)}
                      className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 ${
                        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {m}
                    </button>
                  )
                })}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <PortalThemePreview themeId={previewId} mode={previewMode} size="lg" />
            <dl className="space-y-1.5 rounded-lg border border-border p-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Everyday theme</dt><dd className="font-medium">{getPortalTheme(regular).name}</dd></div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Holiday theme</dt>
                <dd className="text-right font-medium">
                  {holiday ? `${getPortalTheme(holiday.theme).name} · ${formatRange(holiday.window.start, holiday.window.end)}` : "None"}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              {forced
                ? `${previewTheme.name} is a dark-only theme, so customers always see it in dark mode.`
                : "Customers can still switch between light and dark on their own device."}
            </p>
            {saveButton}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
