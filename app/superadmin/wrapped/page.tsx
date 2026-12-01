"use client"

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Gift, Loader2, Play, RefreshCw } from "lucide-react"
import { superadminApi } from "@/lib/superadmin-api"
import { useSuperAdminAuth } from "@/app/superadmin/superadmin-auth-context"
import { StoryPlayer } from "@/components/wrapped/story-player"
import { WrappedLoading, WrappedMessage } from "@/components/wrapped/wrapped-message"
import { getFixture } from "@/lib/wrapped/fixtures"
import { defaultWrappedYear } from "@/lib/wrapped/format"
import { toPlatformStoryData } from "@/lib/wrapped/story-data"
import type { StoryData, WrappedSettings } from "@/lib/wrapped/types"

const DEV = process.env.NODE_ENV !== "production"

function PlatformWrapped() {
  const router = useRouter()
  const params = useSearchParams()
  const { user, loading: authLoading } = useSuperAdminAuth()
  const fixtureKey = params.get("fixture")
  const fixture = useMemo(() => (fixtureKey && (DEV || user) ? getFixture(fixtureKey) : null), [fixtureKey, user])

  const [settings, setSettings] = useState<WrappedSettings | null>(null)
  const [story, setStory] = useState<StoryData | null>(null)
  const [mode, setMode] = useState<"internal" | "public">("internal")
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savingFlag, setSavingFlag] = useState(false)
  const year = settings?.year ?? defaultWrappedYear()

  useEffect(() => {
    if (fixture || authLoading) return
    if (!user) router.replace("/superadmin/login")
  }, [fixture, authLoading, user, router])

  useEffect(() => {
    if (!user) return
    superadminApi.getWrappedSettings().then(setSettings).catch(() => {})
  }, [user])

  const load = useCallback(async (refresh = false) => {
    setLoading(true)
    setError(null)
    try {
      setStory(toPlatformStoryData(await superadminApi.getPlatformWrapped(year, refresh)))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load Platform Wrapped.")
    } finally {
      setLoading(false)
    }
  }, [year])

  useEffect(() => {
    if (!fixture && user) void load()
  }, [fixture, user, load])

  const toggleEnabled = async () => {
    if (!settings || savingFlag) return
    setSavingFlag(true)
    try { setSettings(await superadminApi.updateWrappedSettings({ wrapped_enabled: !settings.wrapped_enabled })) } catch { /* surfaced by unchanged switch */ } finally { setSavingFlag(false) }
  }

  const data = fixture ?? story
  const exit = useCallback(() => setPlaying(false), [])

  if (playing && data) {
    return <StoryPlayer story={data} onExit={exit} publicMode={mode === "public"} storageKey={`platform:${data.year}:${mode}`} chip={mode === "public" ? "Public / marketing mode" : "Internal mode"} />
  }
  if (!fixture && (authLoading || !user)) return <WrappedLoading />
  if (error && !data) return <WrappedMessage title="Platform Wrapped isn't available" body={error} href="/superadmin" cta="Back to dashboard" onRetry={() => load()} />

  const choice = (value: "internal" | "public", title: string, body: string) => (
    <button
      type="button" role="radio" aria-checked={mode === value} onClick={() => setMode(value)}
      className={`flex-1 rounded-2xl border p-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${mode === value ? "border-white bg-white/20" : "border-white/30 bg-black/20 hover:bg-white/10"}`}
    >
      <span className="block text-base font-extrabold">{title}</span>
      <span className="mt-1 block text-sm font-medium">{body}</span>
    </button>
  )

  return (
    <main className="flex min-h-dvh items-center justify-center p-6 text-white" style={{ background: "linear-gradient(160deg, #0a1330 0%, #0f4c5c 100%)" }}>
      <div className="w-full max-w-xl space-y-6">
        <Link href="/superadmin" className="inline-flex items-center gap-2 text-sm font-semibold text-white underline-offset-4 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to dashboard
        </Link>
        <div>
          <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15"><Gift className="h-7 w-7" aria-hidden /></span>
          <h1 className="text-3xl font-extrabold tracking-tight">Platform Wrapped {year}</h1>
          <p className="mt-2 text-base font-medium">Netily&apos;s year across every ISP. Pick who it&apos;s for, then press play.</p>
        </div>

        <div role="radiogroup" aria-label="Wrapped mode" className="flex flex-col gap-3 sm:flex-row">
          {choice("internal", "Internal", "Every card, including revenue and named ISPs.")}
          {choice("public", "Public / marketing", "Hides revenue and ISP names, ready to share.")}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button" disabled={!data || loading} onClick={() => setPlaying(true)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 text-base font-bold text-slate-900 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
            {loading ? "Loading…" : "Play"}
          </button>
          {!fixture && (
            <button
              type="button" disabled={loading} onClick={() => load(true)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-white/40 bg-black/20 px-5 text-sm font-bold disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden /> Refresh data
            </button>
          )}
        </div>
        {error && <p role="alert" className="text-sm font-semibold text-amber-200">{error}</p>}

        {settings && (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/25 bg-black/25 p-4">
            <div>
              <p className="text-sm font-extrabold">Wrapped for ISP owners</p>
              <p className="text-sm font-medium">
                {settings.wrapped_enabled ? "On" : "Off"} · window {settings.window.start} to {settings.window.end}
              </p>
            </div>
            <button
              type="button" role="switch" aria-checked={settings.wrapped_enabled} aria-label="Enable Netily Wrapped for ISP owners" disabled={savingFlag} onClick={toggleEnabled}
              className="relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
              style={{ background: settings.wrapped_enabled ? "#4ade80" : "rgba(255,255,255,0.35)" }}
            >
              <span className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all" style={{ left: settings.wrapped_enabled ? "1.5rem" : "0.25rem" }} />
            </button>
          </div>
        )}
      </div>
    </main>
  )
}

export default function PlatformWrappedPage() {
  return (
    <Suspense fallback={<WrappedLoading />}>
      <PlatformWrapped />
    </Suspense>
  )
}
