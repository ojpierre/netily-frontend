"use client"

import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import type { Playbook, RetentionConfig } from "@/lib/retention/types"
import { Icon } from "./parts"

export function PlaybooksPanel({
  loading,
  config,
  playbooks,
  onToggle,
}: {
  loading?: boolean
  config: RetentionConfig
  playbooks: Playbook[]
  onToggle: (id: string, enabled: boolean) => Promise<void>
}) {
  if (loading) {
    return (
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
      </div>
    )
  }
  const on = playbooks.filter((p) => p.enabled).length
  return (
    <div className="min-w-0 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Playbooks</h2>
        <p className="text-sm text-muted-foreground">
          {config.playbookIntro} <span className="font-medium text-foreground">{on} of {playbooks.length} running.</span>
        </p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {playbooks.map((p) => (
          <li
            key={p.id}
            className={cn(
              "flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm transition-colors",
              p.enabled ? "border-emerald-500/40" : "border-border/70",
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  p.enabled
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Icon name={p.icon} className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold leading-snug text-foreground">{p.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.description}</p>
              </div>
              <Switch
                className="data-[state=unchecked]:bg-slate-500 dark:data-[state=unchecked]:bg-slate-500"
                checked={p.enabled}
                aria-label={`${p.enabled ? "Pause" : "Turn on"} ${p.name}`}
                onCheckedChange={async (v) => {
                  await onToggle(p.id, v)
                  toast.success(v ? "Playbook turned on" : "Playbook paused")
                }}
              />
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border/60 pt-3 text-xs text-muted-foreground">
              <span>Last run: <span className="font-medium text-foreground">{p.lastRun}</span></span>
              <span>{p.stat}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
