"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Bell, CheckCheck, CircleAlert, CircleCheck, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { customerApi, type PortalNotification } from "@/lib/customer-api"
import { cn } from "@/lib/utils"

const POLL_MS = 60_000

function timeAgo(iso: string) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return "just now"
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  return d === 1 ? "yesterday" : `${d} days ago`
}

/** Stored links may be absolute (from SMS/email); route inside the portal by path. */
function toPath(url: string) {
  if (!url) return "/customer/invoices"
  try {
    const u = new URL(url, window.location.origin)
    return `${u.pathname}${u.search}`
  } catch {
    return url
  }
}

/**
 * Portal notification bell: new invoices, reminders and receipts.
 * Polls every minute while the tab is visible.
 */
export function NotificationBell({ className, side = "bottom" }: { className?: string; side?: "bottom" | "right" }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<PortalNotification[]>([])
  const [unread, setUnread] = useState(0)

  const load = useCallback(async () => {
    if (typeof window === "undefined" || !localStorage.getItem("customerToken")) return
    try {
      const res = await customerApi.getNotifications()
      setItems(res.results)
      setUnread(res.unread_count)
    } catch {
      // quiet: the bell is non-critical
    }
  }, [])

  useEffect(() => {
    load()
    const tick = () => document.visibilityState === "visible" && load()
    const t = window.setInterval(tick, POLL_MS)
    document.addEventListener("visibilitychange", tick)
    return () => {
      window.clearInterval(t)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [load])

  const openItem = async (n: PortalNotification) => {
    setOpen(false)
    if (!n.is_read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)))
      setUnread((u) => Math.max(0, u - 1))
      customerApi.markNotificationsRead([n.id]).catch(() => {})
    }
    router.push(toPath(n.url))
  }

  const markAll = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })))
    setUnread(0)
    customerApi.markNotificationsRead("all").catch(() => {})
  }

  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications"

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) load() }}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} className={cn("relative", className)}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-white ring-2 ring-sidebar">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent side={side} align="end" sideOffset={8} className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <button onClick={markAll} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus:outline-none focus-visible:underline">
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          )}
        </div>
        {items.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <Bell className="mx-auto mb-2 h-7 w-7 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium">You&apos;re all caught up</p>
            <p className="text-xs text-muted-foreground">New invoices and receipts will show here.</p>
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {items.map((n) => {
              const Icon = n.tone === "success" ? CircleCheck : n.tone === "danger" ? CircleAlert : FileText
              return (
                <li key={n.id}>
                  <button
                    onClick={() => openItem(n)}
                    className={cn(
                      "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus:outline-none focus-visible:bg-muted/70",
                      !n.is_read && "bg-primary/5",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        n.tone === "success" ? "bg-emerald-500/15" : n.tone === "danger" ? "bg-destructive/15" : "bg-primary/10",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4",
                          n.tone === "success" ? "text-emerald-600 dark:text-emerald-400" : n.tone === "danger" ? "text-destructive" : "text-primary",
                        )}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className={cn("text-sm", n.is_read ? "font-medium" : "font-semibold")}>{n.title}</span>
                        {!n.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.message}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">{timeAgo(n.created_at)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}
