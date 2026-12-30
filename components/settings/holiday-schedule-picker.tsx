"use client"

import { useMemo } from "react"
import { CalendarClock, Sparkles } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import {
  formatRange,
  formatScheduleDate,
  seasonalPresets,
  toLocalISODate,
  type Season,
  type SeasonalPresetId,
} from "@/lib/seasonal-schedule"

/** A booked holiday theme window. `end` null = until removed. Dates are "YYYY-MM-DD". */
export interface HolidayWindow {
  preset: SeasonalPresetId
  start: string
  end: string | null
}

export function defaultHolidayWindow(now = new Date(), season: Season = "christmas"): HolidayWindow {
  const p = seasonalPresets(now, season)[0]
  return { preset: p.id, start: p.start, end: p.end }
}

export function holidayWindowState(w: HolidayWindow, today = toLocalISODate(new Date())): "upcoming" | "active" | "ended" {
  if (today < w.start) return "upcoming"
  if (w.end && today > w.end) return "ended"
  return "active"
}

/**
 * Pick when a holiday theme runs: the season's presets (Christmas: Holiday season, All of
 * December, Christmas week; New Year: New Year week, Eve and Day, Through 7 January; both:
 * Until I remove it) or custom dates, plus a plain-language status line.
 * Controlled: the parent saves it with the rest of the form.
 */
export function HolidaySchedulePicker({
  value,
  onChange,
  holidayName,
  regularName,
  season = "christmas",
  className,
}: {
  value: HolidayWindow
  onChange: (next: HolidayWindow) => void
  holidayName: string
  regularName: string
  season?: Season
  className?: string
}) {
  const now = useMemo(() => new Date(), [])
  const today = toLocalISODate(now)
  const presets = useMemo(() => seasonalPresets(now, season), [now, season])
  const state = holidayWindowState(value, today)
  const customValid = !!value.start && (!value.end || value.end >= value.start)

  return (
    <div className={cn("space-y-3", className)}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`When ${holidayName} shows`}>
        {presets.map((p) => (
          <Option
            key={p.id}
            selected={value.preset === p.id}
            label={p.label}
            // the booked dates for the chosen option, today's dates for the others
            range={value.preset === p.id ? formatRange(value.start, value.end, now) : formatRange(p.start, p.end, now)}
            onSelect={() => onChange({ preset: p.id, start: p.start, end: p.end })}
          />
        ))}
        <Option
          selected={value.preset === "custom"}
          label="Custom dates"
          range={value.preset === "custom" && customValid ? formatRange(value.start, value.end, now) : "Pick a start and end"}
          onSelect={() => onChange({ ...value, preset: "custom" })}
        />
      </div>

      {value.preset === "custom" && (
        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/40 p-3">
          <div className="grid gap-1.5">
            <Label htmlFor="holiday-start" className="text-xs">Starts</Label>
            <Input
              id="holiday-start"
              type="date"
              min={today}
              value={value.start}
              onChange={(e) => {
                const start = e.target.value
                onChange({ ...value, start, end: value.end && value.end < start ? start : value.end })
              }}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="holiday-end" className="text-xs">Ends <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input
              id="holiday-end"
              type="date"
              min={value.start || today}
              value={value.end ?? ""}
              onChange={(e) => onChange({ ...value, end: e.target.value || null })}
            />
          </div>
        </div>
      )}

      <p
        aria-live="polite"
        className={cn(
          "flex items-start gap-2 rounded-lg border p-3 text-sm",
          state === "ended" ? "border-border bg-muted/40 text-muted-foreground" : "border-primary/25 bg-primary/5 text-foreground",
        )}
      >
        {state === "active" ? (
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        )}
        <span>
          {state === "ended" ? (
            <>These dates have passed, so customers see {regularName}. Pick new dates to show {holidayName} again.</>
          ) : state === "upcoming" ? (
            <>
              <strong>{holidayName}</strong> starts <strong>{formatScheduleDate(value.start, now)}</strong>
              {value.end ? <> and runs until {formatScheduleDate(value.end, now)}</> : <> and stays until you remove it</>}.
              {" "}Until then customers see {regularName}.
            </>
          ) : (
            <>
              <strong>{holidayName}</strong> shows {value.start === today ? "from today" : "now"}
              {value.end ? <> until <strong>{formatScheduleDate(value.end, now)}</strong>, then {regularName} comes back by itself.</> : <> until you remove it.</>}
            </>
          )}
        </span>
      </p>
    </div>
  )
}

function Option({ selected, label, range, onSelect }: { selected: boolean; label: string; range: string; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex items-center gap-2.5 rounded-lg border-2 px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground/40",
      )}
    >
      <span aria-hidden="true" className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2", selected ? "border-primary" : "border-muted-foreground/40")}>
        {selected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-tight">{label}</span>
        <span className={cn("block text-xs tabular-nums", selected ? "text-primary" : "text-muted-foreground")}>{range}</span>
      </span>
    </button>
  )
}
