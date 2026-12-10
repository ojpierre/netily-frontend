"use client"

// Shared plumbing so any part of the dashboard (the greeting card, a page) can
// ask the Netily Assistant a question without owning the panel. The launcher
// owns the panel and listens for ASK_EVENT.
import { useEffect, useState } from "react"
import { aiApi, type AiStatus } from "@/lib/ai-assistant-api"

export const ASK_EVENT = "netily:assistant:ask"

const MISS_KEY = "netily-ai-status-miss"
const MISS_TTL_MS = 10 * 60 * 1000

function recentlyMissed() {
  try {
    const t = Number(sessionStorage.getItem(MISS_KEY))
    return !!t && Date.now() - t < MISS_TTL_MS
  } catch {
    return false
  }
}

let statusPromise: Promise<AiStatus | null> | null = null

/** One /ai/status/ request per page load, shared by every caller. Resolves null when the assistant is off or unreachable. */
export function loadAssistantStatus(): Promise<AiStatus | null> {
  if (recentlyMissed()) return Promise.resolve(null)
  if (!statusPromise) {
    statusPromise = aiApi
      .getStatus()
      .then((s) => (s && s.enabled ? s : null))
      .catch(() => {
        try {
          sessionStorage.setItem(MISS_KEY, String(Date.now()))
        } catch {
          /* storage unavailable */
        }
        statusPromise = null // allow a later retry once the miss expires
        return null
      })
  }
  return statusPromise
}

export function useAssistantStatus(): AiStatus | null {
  const [status, setStatus] = useState<AiStatus | null>(null)
  useEffect(() => {
    let alive = true
    loadAssistantStatus().then((s) => alive && setStatus(s))
    return () => {
      alive = false
    }
  }, [])
  return status
}

/** Open the assistant and send `text` as the first message of a new chat. */
export function askAssistant(text: string) {
  const message = text.trim()
  if (!message) return
  window.dispatchEvent(new CustomEvent<{ message: string }>(ASK_EVENT, { detail: { message } }))
}
