"use client"

import { useCallback, useEffect, useState } from "react"
import { adminApi } from "@/lib/admin-api"
import type { WrappedStatus } from "./types"

// Module-level cache: the layout, banner and sidebar share one request.
let cached: WrappedStatus | null = null
let inflight: Promise<WrappedStatus | null> | null = null
const listeners = new Set<(s: WrappedStatus | null) => void>()

function publish(next: WrappedStatus | null) {
  cached = next
  listeners.forEach((fn) => fn(next))
}

function load(force = false): Promise<WrappedStatus | null> {
  if (cached && !force) return Promise.resolve(cached)
  if (inflight) return inflight
  inflight = adminApi
    .getWrappedStatus()
    .then((s) => { publish(s); return s })
    .catch(() => null) // Wrapped is a bonus surface: never break the dashboard
    .finally(() => { inflight = null })
  return inflight
}

const openedKey = (year: number) => `netily-wrapped-opened:${year}`

export function wrappedWasOpenedLocally(year: number): boolean {
  try { return window.localStorage.getItem(openedKey(year)) === "1" } catch { return false }
}

export function markWrappedOpenedLocally(year: number) {
  try { window.localStorage.setItem(openedKey(year), "1") } catch { /* ignore */ }
  if (cached) publish({ ...cached, opened: true })
}

export function markWrappedCompleted() {
  if (cached) publish({ ...cached, opened: true, completed: true })
}

/** Wrapped status for the signed-in admin user (null until loaded or when unavailable). */
export function useWrappedStatus(enabled = true): { status: WrappedStatus | null; loading: boolean; refresh: () => void } {
  const [status, setStatus] = useState<WrappedStatus | null>(cached)
  const [loading, setLoading] = useState(!cached && enabled)

  useEffect(() => {
    if (!enabled) return
    let alive = true
    const onChange = (s: WrappedStatus | null) => { if (alive) setStatus(s) }
    listeners.add(onChange)
    load().then((s) => { if (alive) { setStatus(s); setLoading(false) } })
    return () => { alive = false; listeners.delete(onChange) }
  }, [enabled])

  const refresh = useCallback(() => { load(true).then(setStatus) }, [])
  return { status, loading, refresh }
}
