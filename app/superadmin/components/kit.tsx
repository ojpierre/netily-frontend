"use client"

/*
 * Building blocks for the superadmin tenant detail page.
 *
 * Everything is written with slate (surfaces, text) and violet (accent) classes,
 * the same as the rest of the superadmin, so it follows the active theme in
 * superadmin-themes.css. Status colours (emerald, amber, red, sky) keep their
 * meaning in every theme and always come with a text label, never colour alone.
 */

import React from "react"
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react"

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ")

// ───────── formatting ─────────
const nf = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 })
export const num = (n: number | null | undefined) => nf.format(Number(n) || 0)
export function money(n: number | null | undefined, cur = "KSh") {
  const v = Number(n) || 0
  if (Math.abs(v) >= 1e6) return `${cur} ${(v / 1e6).toFixed(Math.abs(v) >= 1e7 ? 1 : 2)}M`
  return `${cur} ${num(v)}`
}
export const compact = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(Math.round(n))
export const fdate = (d?: string | null, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Date(d).toLocaleDateString("en-KE", o) : "—"
export const fdatetime = (d?: string | null) =>
  d ? new Date(d).toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"
const ACRONYMS = new Set(["isp", "wisp", "sms", "ip", "kra", "olt", "ont", "api"])
export const titleCase = (s?: string | null) =>
  (s || "")
    .replace(/_/g, " ")
    .replace(/\b\w+/g, (w) => (ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))

// ───────── shared class strings ─────────
export const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 focus-visible:ring-offset-0"
export const eyebrow = "text-[11px] font-semibold uppercase tracking-wider text-slate-500"
export const inputCls =
  "border-slate-700 bg-slate-950/60 text-slate-100 placeholder:text-slate-500 focus-visible:border-violet-500/60 focus-visible:ring-violet-500/30"

// ───────── tones ─────────
export type Tone = "good" | "warn" | "bad" | "info" | "accent" | "neutral"
export const toneCls: Record<Tone, string> = {
  good: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25",
  warn: "bg-amber-500/10 text-amber-300 ring-amber-500/25",
  bad: "bg-red-500/10 text-red-300 ring-red-500/25",
  info: "bg-sky-500/10 text-sky-300 ring-sky-500/25",
  accent: "bg-violet-500/10 text-violet-300 ring-violet-500/30",
  neutral: "bg-slate-800 text-slate-300 ring-slate-700",
}
const dotCls: Record<Tone, string> = {
  good: "bg-emerald-400", warn: "bg-amber-400", bad: "bg-red-400", info: "bg-sky-400", accent: "bg-violet-400", neutral: "bg-slate-500",
}

export function Pill({ tone = "neutral", dot = false, children, className }: {
  tone?: Tone; dot?: boolean; children: React.ReactNode; className?: string
}) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", toneCls[tone], className)}>
      {dot && <span className={cx("h-1.5 w-1.5 rounded-full", dotCls[tone])} aria-hidden />}
      {children}
    </span>
  )
}

/** Maps any backend status string to a tone, so pills read the same everywhere on the page. */
export function statusTone(s?: string | null): Tone {
  const v = (s || "").toLowerCase()
  if (["active", "online", "connected", "paid", "in_use", "healthy"].includes(v)) return "good"
  if (["trial", "trialing", "watch", "warning", "maintenance", "invoiced", "pending", "past_due"].includes(v)) return "warn"
  if (["suspended", "cancelled", "canceled", "expired", "trial_expired", "offline", "faulty", "error", "at_risk", "inactive", "failed"].includes(v)) return "bad"
  if (["in_stock", "assigned"].includes(v)) return "info"
  return "neutral"
}

export function StatusPill({ status, label }: { status?: string | null; label?: string }) {
  return <Pill tone={statusTone(status)} dot>{label || titleCase(status) || "—"}</Pill>
}

// ───────── surfaces ─────────
export function Panel({ title, description, icon: Icon, action, children, className, bodyClassName, as: Tag = "section" }: {
  title?: React.ReactNode
  description?: React.ReactNode
  icon?: LucideIcon
  action?: React.ReactNode
  children?: React.ReactNode
  className?: string
  bodyClassName?: string
  as?: "section" | "div"
}) {
  return (
    <Tag className={cx("min-w-0 rounded-2xl border border-slate-800 bg-slate-900/70 shadow-sm shadow-black/10", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            {title && (
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                {Icon && <Icon className="h-4 w-4 shrink-0 text-violet-400" aria-hidden />}
                {title}
              </h3>
            )}
            {description && <p className="mt-1 text-xs leading-relaxed text-slate-400">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cx(title || action ? "px-5 pb-5 pt-4" : "p-5", bodyClassName)}>{children}</div>
    </Tag>
  )
}

export function Delta({ v, suffix = "", invert = false }: { v: number | null | undefined; suffix?: string; invert?: boolean }) {
  if (v === null || v === undefined || Number.isNaN(v)) return <span className="text-xs text-slate-500">No change data</span>
  const good = invert ? v <= 0 : v >= 0
  const Icon = v >= 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cx("inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums", good ? "text-emerald-400" : "text-red-400")}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      <span className="sr-only">{v >= 0 ? "up" : "down"}</span>
      {v >= 0 ? "+" : ""}{v}%{suffix}
    </span>
  )
}

export function StatTile({ label, value, foot, icon: Icon, featured = false, onClick, title }: {
  label: string
  value: React.ReactNode
  foot?: React.ReactNode
  icon?: LucideIcon
  featured?: boolean
  onClick?: () => void
  title?: string
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={cx(eyebrow, featured && "text-violet-200/80")}>{label}</span>
        {Icon && (
          <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-lg", featured ? "bg-white/15 text-white" : "bg-violet-500/10 text-violet-400")}>
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
      <p className={"mt-3 truncate text-2xl font-semibold tabular-nums tracking-tight text-white"}>{value}</p>
      {foot && <div className={cx("mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs", featured ? "text-violet-100/80" : "text-slate-400")}>{foot}</div>}
    </>
  )
  const cls = cx(
    "min-w-0 rounded-2xl border p-5 text-left",
    featured
      ? "border-violet-500/40 bg-gradient-to-br from-violet-600 to-violet-800 shadow-lg shadow-violet-950/40"
      : "border-slate-800 bg-slate-900/70",
  )
  if (!onClick) return <div className={cls}>{body}</div>
  return (
    <button type="button" onClick={onClick} title={title} className={cx(cls, "transition-colors hover:border-slate-700 hover:bg-slate-900", focusRing)}>
      {body}
    </button>
  )
}

export function EmptyState({ icon: Icon, title, children, action }: {
  icon?: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-800 text-slate-400">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      )}
      <p className="mt-3 text-sm font-medium text-slate-200">{title}</p>
      {children && <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-400">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Bone({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-lg bg-slate-800/70 motion-reduce:animate-none", className)} />
}

/** Accessible two- or three-way switch (radiogroup). */
export function Segmented<T extends string | number>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-slate-800 bg-slate-950/60 p-0.5">
      {options.map((o) => {
        const on = value === o.v
        return (
          <button
            key={String(o.v)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.v)}
            className={cx(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              focusRing,
              on ? "bg-slate-800 text-white shadow-sm" : "text-slate-400 hover:text-slate-200",
            )}
          >
            {o.l}
          </button>
        )
      })}
    </div>
  )
}

/** Label/value rows for detail panels. */
export function DefinitionList({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-slate-800/80">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 py-2.5 text-sm">
          <dt className="text-slate-400">{k}</dt>
          <dd className="min-w-0 break-words text-slate-100">{v || <span className="text-slate-500">—</span>}</dd>
        </div>
      ))}
    </dl>
  )
}
