"use client"

/*
 * Quick actions on the tenant dashboard.
 *
 * Each shortcut is a full-width tile: a tinted icon, a name, one line saying
 * what lives there, and (where the dashboard already has the numbers) a live
 * status pill, so the tile answers "do I need to go there?" before the click.
 * Colours come from theme tokens like the KPI cards above, so every colour
 * theme and dark mode follow along.
 */

import Link from "next/link"
import type { ComponentType } from "react"
import { ArrowUpRight, BarChart3, CreditCard, FileText, LifeBuoy, Router, Users, Zap } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface QuickActionStats {
  customers?: number
  routersTotal?: number
  routersOffline?: number
  openTickets?: number
  revenueToday?: number
}

type Tone = "neutral" | "good" | "warn" | "bad"
type Status = { text: string; tone: Tone } | null

interface ActionDef {
  href: string
  label: string
  description: string
  icon: ComponentType<{ className?: string }>
  accent: string
  status?: (s: QuickActionStats) => Status
}

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-KE")

export const QUICK_ACTIONS: ActionDef[] = [
  {
    href: "/admin/users",
    label: "Customers",
    description: "Accounts, plans and sessions",
    icon: Users,
    accent: "var(--primary)",
    status: (s) => (s.customers != null ? { text: `${compact(s.customers)} total`, tone: "neutral" } : null),
  },
  {
    href: "/admin/routers",
    label: "Routers",
    description: "Health, uptime and configs",
    icon: Router,
    accent: "var(--chart-2)",
    status: (s) => {
      if (s.routersTotal == null) return null
      if (s.routersTotal === 0) return { text: "None added", tone: "warn" }
      const off = s.routersOffline ?? 0
      return off > 0 ? { text: `${off} offline`, tone: "bad" } : { text: "All online", tone: "good" }
    },
  },
  {
    href: "/admin/payments",
    label: "Payments",
    description: "M-Pesa and cash received",
    icon: CreditCard,
    accent: "var(--success, #16a34a)",
    status: (s) => {
      if (s.revenueToday == null) return null
      return s.revenueToday > 0
        ? { text: `KSh ${compact(s.revenueToday)} today`, tone: "good" }
        : { text: "None today", tone: "neutral" }
    },
  },
  {
    href: "/admin/tickets",
    label: "Support tickets",
    description: "Customer issues and replies",
    icon: LifeBuoy,
    accent: "var(--warning, #f59e0b)",
    status: (s) => {
      if (s.openTickets == null) return null
      return s.openTickets > 0 ? { text: `${s.openTickets} open`, tone: "warn" } : { text: "All clear", tone: "good" }
    },
  },
  {
    href: "/admin/plans",
    label: "Plans",
    description: "PPPoE and hotspot packages",
    icon: BarChart3,
    accent: "var(--chart-3)",
  },
  {
    href: "/admin/invoices",
    label: "Invoices",
    description: "Bills, balances and reminders",
    icon: FileText,
    accent: "var(--chart-5)",
  },
]

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  good: "bg-[color-mix(in_srgb,var(--success,#16a34a)_14%,transparent)] text-[color:var(--success,#16a34a)]",
  warn: "bg-[color-mix(in_srgb,var(--warning,#f59e0b)_18%,transparent)] text-[color:color-mix(in_srgb,var(--warning,#f59e0b)_70%,var(--foreground))]",
  bad: "bg-destructive/12 text-destructive",
}

export function DashboardQuickActions({
  canOpen,
  stats,
  loading,
  className,
}: {
  canOpen: (href: string) => boolean
  stats?: QuickActionStats
  loading?: boolean
  className?: string
}) {
  const actions = QUICK_ACTIONS.filter((a) => canOpen(a.href))

  return (
    <section
      aria-labelledby="quick-actions-title"
      className={cn(
        "flex flex-col rounded-xl border border-border/70 bg-card p-5 shadow-sm",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--warning,#f59e0b)_16%,transparent)] text-[color:var(--warning,#f59e0b)]">
            <Zap className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 id="quick-actions-title" className="text-sm font-semibold tracking-tight text-foreground">
              Quick actions
            </h2>
            <p className="text-xs text-muted-foreground">Jump straight into today&apos;s work</p>
          </div>
        </div>
      </header>

      {actions.length === 0 ? (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border px-4 py-10 text-center">
          <Zap className="mb-2 h-6 w-6 text-muted-foreground/60" aria-hidden />
          <p className="text-sm font-medium text-foreground">No shortcuts for your role yet</p>
          <p className="mt-1 max-w-[16rem] text-xs text-muted-foreground">
            Ask an admin to give your role access to the pages you use most.
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid flex-1 auto-rows-fr gap-2.5 sm:grid-cols-2">
          {actions.map((action) => {
            const Icon = action.icon
            const status = stats && action.status ? action.status(stats) : null
            return (
              <li key={action.href}>
                <Link
                  href={action.href}
                  style={{ ["--qa" as string]: action.accent }}
                  className={cn(
                    "group relative flex h-full flex-row items-center gap-3 overflow-hidden rounded-lg border border-border/70 bg-background/40 p-3 sm:min-h-[112px] sm:flex-col sm:items-stretch sm:gap-0 sm:p-3.5",
                    "transition-all duration-200 hover:-translate-y-px hover:border-[color-mix(in_srgb,var(--qa)_45%,var(--border))] hover:bg-[color-mix(in_srgb,var(--qa)_5%,var(--card))] hover:shadow-sm",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                  )}
                >
                  <span
                    aria-hidden
                    className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-[var(--qa)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  />
                  {/* Phones: one compact row (icon, text, status). sm+: stacked tile. */}
                  <span className="contents sm:flex sm:items-start sm:justify-between sm:gap-2">
                    <span className="order-1 grid h-10 w-10 shrink-0 place-items-center rounded-lg sm:order-none bg-[color-mix(in_srgb,var(--qa)_13%,transparent)] text-[color:var(--qa)] transition-transform duration-200 group-hover:scale-105 motion-reduce:group-hover:scale-100">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    {action.status && loading && !status ? (
                      <Skeleton className="order-3 h-5 w-16 shrink-0 rounded-full bg-muted sm:order-none" />
                    ) : status ? (
                      <span
                        className={cn(
                          "order-3 shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4 tabular-nums sm:order-none",
                          TONE_CLASS[status.tone],
                        )}
                      >
                        {status.text}
                      </span>
                    ) : (
                      <ArrowUpRight
                        aria-hidden
                        className="order-3 h-4 w-4 shrink-0 text-muted-foreground/40 transition-all sm:order-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                      />
                    )}
                  </span>
                  <span className="order-2 block min-w-0 flex-1 sm:order-none sm:mt-auto sm:flex-none sm:pt-3">
                    <span className="flex items-center gap-1 text-sm font-semibold text-foreground">
                      <span className="truncate">{action.label}</span>
                      {status && (
                        <ArrowUpRight
                          aria-hidden
                          className="h-3.5 w-3.5 shrink-0 text-muted-foreground/0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-muted-foreground"
                        />
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{action.description}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
