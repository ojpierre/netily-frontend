"use client"

import React, { useEffect, useState } from "react"
import { superadminApi } from "@/lib/superadmin-api"
import type { WrappedSettings } from "@/lib/wrapped/types"
import { WrappedBannerView } from "./wrapped-banner"

/**
 * Super admin dashboard banner for the platform-wide Wrapped. Shows during the
 * Wrapped window (1 Dec – 31 Jan) whether or not it is switched on for ISP
 * owners, so the team can preview and refresh it before going live.
 */
export function PlatformWrappedBanner() {
  const [settings, setSettings] = useState<WrappedSettings | null>(null)

  useEffect(() => {
    let alive = true
    superadminApi
      .getWrappedSettings()
      .then((s) => { if (alive) setSettings(s) })
      .catch(() => { /* Wrapped is a bonus surface: never break the dashboard */ })
    return () => { alive = false }
  }, [])

  if (!settings) return null
  const now = Date.now()
  const start = Date.parse(settings.window.start)
  const end = Date.parse(settings.window.end) + 86_400_000 // dates are YYYY-MM-DD; include the whole last day
  if (Number.isFinite(start) && Number.isFinite(end) && (now < start || now > end)) return null

  return (
    <WrappedBannerView
      year={settings.year}
      title={`Netily Wrapped ${settings.year}: the platform's year 🎁`}
      subtitle={
        settings.wrapped_enabled
          ? "Live for ISP owners · Play the platform story or view any ISP's"
          : "Off for ISP owners · Preview it, then switch it on"
      }
      href="/superadmin/wrapped"
      cta="Open Wrapped"
      storageKey={`netily-wrapped-platform-banner-dismissed:${settings.year}`}
    />
  )
}
