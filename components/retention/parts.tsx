"use client"

import type { ComponentType, ReactNode } from "react"
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  Check,
  Clock,
  Ghost,
  Gift,
  Gem,
  Heart,
  Mail,
  MessageSquare,
  Phone,
  Repeat,
  Sparkles,
  TimerOff,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react"
import { Area, AreaChart, ResponsiveContainer } from "recharts"
import { cn } from "@/lib/utils"
import { expiryLabel, expiryTone, initials, toneClass, toneStroke } from "@/lib/retention/format"
import type { IconKey, Member, SegmentDef, Tone } from "@/lib/retention/types"

export const ICONS: Record<IconKey, ComponentType<{ className?: string }>> = {
  expired: TimerOff,
  clock: Clock,
  alert: AlertTriangle,
  trophy: Trophy,
  gem: Gem,
  sparkles: Sparkles,
  heart: Heart,
  gift: Gift,
  message: MessageSquare,
  mail: Mail,
  zap: Zap,
  repeat: Repeat,
  phone: Phone,
  users: Users,
  ghost: Ghost,
  calendar: CalendarDays,
  trending: TrendingUp,
}

export function Icon({ name, className }: { name: IconKey; className?: string }) {
  const C = ICONS[name] ?? CalendarClock
  return <C className={className} />
}

const AVATAR_TONES: Tone[] = ["sky", "violet", "emerald", "amber", "rose", "slate"]

export function MemberAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const tone = AVATAR_TONES[h % AVATAR_TONES.length]
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        toneClass[tone],
        size === "sm" && "size-8 text-xs",
        size === "md" && "size-9 text-xs",
        size === "lg" && "size-12 text-base",
      )}
    >
      {initials(name)}
    </span>
  )
}

export function Pill({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

const short = (s: string) => {
  const w = s.split(" ").pop() ?? s
  return w[0].toUpperCase() + w.slice(1)
}

export function ScorePill({ m, kind, names }: { m: Member; kind: "risk" | "loyalty"; names: { risk: string; loyalty: string } }) {
  if (kind === "risk") {
    const v = m.churnRisk
    const tone: Tone = v >= 70 ? "rose" : v >= 45 ? "amber" : "emerald"
    return <Pill tone={tone}>{short(names.risk)} {v}%</Pill>
  }
  const v = m.loyalty
  const tone: Tone = v >= 80 ? "emerald" : v >= 55 ? "sky" : "amber"
  return <Pill tone={tone}>{short(names.loyalty)} {v}</Pill>
}

export function ExpiryPill({ m }: { m: Member }) {
  return <Pill tone={expiryTone(m)}>{expiryLabel(m)}</Pill>
}

export function KindBadge({ kind }: { kind: string }) {
  const tone: Tone = kind === "Hotspot" ? "violet" : kind === "Trial" ? "amber" : kind === "Annual" ? "emerald" : "sky"
  return <Pill tone={tone}>{kind}</Pill>
}

export function TagChip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
      {children}
    </span>
  )
}

export function Sparkline({ data, tone }: { data: number[]; tone: Tone }) {
  const rows = data.map((v, i) => ({ i, v }))
  const id = `sp-${tone}-${data.length}-${Math.round(data[0] ?? 0)}`
  return (
    <div className="h-9 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={toneStroke[tone]} stopOpacity={0.35} />
              <stop offset="100%" stopColor={toneStroke[tone]} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={toneStroke[tone]}
            strokeWidth={1.75}
            fill={`url(#${id})`}
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function SuccessPanel({ title, lines, children }: { title: string; lines?: string[]; children?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200">
        <Check className="size-7" />
      </span>
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {lines?.map((l) => (
        <p key={l} className="max-w-sm text-sm text-muted-foreground">
          {l}
        </p>
      ))}
      {children}
    </div>
  )
}

export function PhonePreview({ text, label }: { text: string; label?: string }) {
  return (
    <div className="rounded-xl border border-border bg-muted/40 p-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{label ?? "What they receive"}</p>
      <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-card px-3 py-2 text-sm leading-relaxed text-foreground shadow-sm ring-1 ring-border">
        {text || <span className="text-muted-foreground">Nothing to preview yet</span>}
      </div>
    </div>
  )
}

export function segmentOf(cfgSegments: SegmentDef[], id: string) {
  return cfgSegments.find((s) => s.id === id)
}
