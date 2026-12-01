"use client"

import React, { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"
import { superadminApi } from "@/lib/superadmin-api"
import { useSuperAdminAuth } from "@/app/superadmin/superadmin-auth-context"
import { StoryPlayer } from "@/components/wrapped/story-player"
import { WrappedLoading, WrappedMessage } from "@/components/wrapped/wrapped-message"
import { defaultWrappedYear } from "@/lib/wrapped/format"
import { toStoryData } from "@/lib/wrapped/story-data"
import type { StoryData } from "@/lib/wrapped/types"

export default function TenantWrappedPage() {
  const { tenantId } = useParams<{ tenantId: string }>()
  const router = useRouter()
  const { user, loading: authLoading } = useSuperAdminAuth()
  const [story, setStory] = useState<StoryData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!authLoading && !user) router.replace("/superadmin/login")
  }, [authLoading, user, router])

  const load = useCallback(async (refresh = false) => {
    if (!tenantId) return
    setError(null)
    if (refresh) setRefreshing(true)
    try {
      let year = defaultWrappedYear()
      try { year = (await superadminApi.getWrappedSettings()).year } catch { /* fall back to computed year */ }
      setStory(toStoryData(await superadminApi.getTenantWrapped(year, tenantId, refresh)))
      if (refresh) setVersion((v) => v + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this tenant's Wrapped.")
    } finally {
      setRefreshing(false)
    }
  }, [tenantId])

  useEffect(() => { if (user) void load() }, [user, load])

  const back = `/superadmin/tenants/${tenantId}`
  const exit = useCallback(() => router.push(back), [router, back])

  if (authLoading || !user) return <WrappedLoading />
  if (error && !story) return <WrappedMessage title="Wrapped isn't available" body={error} href={back} cta="Back to tenant" onRetry={() => load()} />
  if (!story) return <WrappedLoading label="Loading this ISP's year…" />

  return (
    <StoryPlayer
      key={version}
      story={story}
      onExit={exit}
      storageKey={`tenant:${tenantId}:${story.year}`}
      chip={`Viewing as ${story.isp.name} · superadmin, not counted`}
      headerActions={
        <button
          type="button" onClick={() => load(true)} disabled={refreshing} aria-label="Recompute this tenant's Wrapped"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/55 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      }
    />
  )
}
