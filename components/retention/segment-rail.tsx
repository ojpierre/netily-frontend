"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { kesShort, toneClass } from "@/lib/retention/format"
import type { SegmentDef } from "@/lib/retention/types"
import { Icon } from "./parts"

export interface SegmentStat {
  def: SegmentDef
  count: number
  value: number
}

export function SegmentRail({
  loading,
  stats,
  active,
  onSelect,
}: {
  loading: boolean
  stats: SegmentStat[]
  active: string
  onSelect: (id: string) => void
}) {
  if (loading) {
    return (
      <div className="flex gap-2 lg:flex-col" aria-busy="true">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-32 shrink-0 rounded-xl lg:h-[60px] lg:w-full" />
        ))}
      </div>
    )
  }

  return (
    <nav aria-label="Segments">
      {/* Mobile and tablet: chips */}
      <div className="-mx-4 overflow-x-auto px-4 pb-1 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ul className="flex w-max gap-2">
          {stats.map(({ def, count }) => {
            const on = def.id === active
            return (
              <li key={def.id}>
                <button
                  type="button"
                  aria-current={on ? "true" : undefined}
                  onClick={() => onSelect(def.id)}
                  className={cn(
                    "flex h-10 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-accent",
                  )}
                >
                  <Icon name={def.icon} className="size-4" />
                  {def.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-xs tabular-nums",
                      on ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Desktop: left rail */}
      <ul className="hidden flex-col gap-1.5 lg:flex">
        {stats.map(({ def, count, value }) => {
          const on = def.id === active
          return (
            <li key={def.id}>
              <button
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => onSelect(def.id)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  on
                    ? "border-border bg-card shadow-sm ring-1 ring-primary/30"
                    : "border-transparent hover:border-border/70 hover:bg-card/70",
                )}
              >
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", toneClass[def.tone])}>
                  <Icon name={def.icon} className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">{def.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{kesShort(value)}</span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                    on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
