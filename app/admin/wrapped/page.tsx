"use client"

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { adminApi } from "@/lib/admin-api"
import { useAdminAuth } from "@/app/admin/admin-auth-context"
import { StoryPlayer } from "@/components/wrapped/story-player"
import { WrappedLoading, WrappedMessage } from "@/components/wrapped/wrapped-message"
import { getFixture } from "@/lib/wrapped/fixtures"
import { toStoryData } from "@/lib/wrapped/story-data"
import { markWrappedCompleted, markWrappedOpenedLocally, useWrappedStatus } from "@/lib/wrapped/use-wrapped-status"
import type { StoryData } from "@/lib/wrapped/types"

const DEV = process.env.NODE_ENV !== "production"

function AdminWrapped() {
  const router = useRouter()
  const params = useSearchParams()
  const { user, loading: authLoading } = useAdminAuth()
  const isSuper = !!user?.is_superuser
  const fixtureKey = params.get("fixture")
  const fixtureAllowed = !!fixtureKey && (DEV || isSuper)
  const fixture = useMemo(() => (fixtureAllowed ? getFixture(fixtureKey) : null), [fixtureAllowed, fixtureKey])

  const { status, loading: statusLoading, refresh } = useWrappedStatus(!fixture && !!user)
  const [story, setStory] = useState<StoryData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const viewedRef = useRef(false)
  const year = status?.year ?? new Date().getFullYear()

  useEffect(() => {
    if (fixture || authLoading) return
    if (!user) router.replace("/admin/login")
  }, [fixture, authLoading, user, router])

  const load = useCallback(async () => {
    if (!status?.can_view) return
    setError(null)
    try {
      setStory(toStoryData(await adminApi.getWrapped(status.year)))
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load your Wrapped.")
    }
  }, [status?.can_view, status?.year])

  useEffect(() => { void load() }, [load])

  // 'viewed' once the story is on screen (superuser views are never counted).
  useEffect(() => {
    if (!story || fixture || viewedRef.current) return
    viewedRef.current = true
    markWrappedOpenedLocally(story.year)
    if (!isSuper) adminApi.postWrappedEvent(story.year, "viewed").catch(() => {})
  }, [story, fixture, isSuper])

  const exit = useCallback(() => router.push("/admin"), [router])
  const onReachThanks = useCallback(() => {
    if (fixture || isSuper) return
    markWrappedCompleted()
    adminApi.postWrappedEvent(year, "completed").catch(() => {})
  }, [fixture, isSuper, year])
  const onShared = useCallback(() => {
    if (fixture || isSuper) return
    adminApi.postWrappedEvent(year, "shared").catch(() => {})
  }, [fixture, isSuper, year])

  if (fixture) {
    return <StoryPlayer story={fixture} onExit={exit} storageKey={`fixture:${fixtureKey}`} chip={`Fixture: ${fixtureKey} (design QA, not counted)`} />
  }
  if (authLoading || !user || statusLoading) return <WrappedLoading />
  if (!status) {
    return <WrappedMessage title="We couldn't reach Wrapped" body="Please check your connection and try again." href="/admin" cta="Back to dashboard" onRetry={refresh} />
  }
  if (!status.can_view) {
    return (
      <WrappedMessage
        title={status.enabled ? "Wrapped is for account owners" : "Your Wrapped isn't ready yet"}
        body={status.enabled
          ? "Netily Wrapped is a recap for the person who owns this Netily account. Ask them to open it and share their card with the team."
          : `Netily Wrapped ${status.year} opens on 1 December. We'll have your year ready to celebrate.`}
        href="/admin"
        cta="Back to dashboard"
      />
    )
  }
  if (error) return <WrappedMessage title="We couldn't load your Wrapped" body={error} href="/admin" cta="Back to dashboard" onRetry={load} />
  if (!story) return <WrappedLoading />

  return (
    <StoryPlayer
      story={story}
      onExit={exit}
      onReachThanks={onReachThanks}
      onShared={onShared}
      storageKey={`owner:${story.year}`}
      chip={isSuper ? "Superuser view, not counted" : undefined}
    />
  )
}

export default function AdminWrappedPage() {
  return (
    <Suspense fallback={<WrappedLoading />}>
      <AdminWrapped />
    </Suspense>
  )
}
