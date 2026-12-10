"use client"

import React, { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { Sparkles } from "lucide-react"
import { ASK_EVENT, useAssistantStatus } from "./assistant-bus"
import { AssistantPanel } from "./assistant-panel"

/**
 * Floating "Netily Assistant" button + side panel. Renders nothing until
 * /ai/status/ reports `enabled: true` (hidden on 404 / 401 / 403 / network errors).
 * Mounted once in app/admin/layout.tsx. Shortcut: Ctrl/Cmd+J. Other components
 * open it with a question through askAssistant() (see assistant-bus).
 */
export function AssistantLauncher() {
  const pathname = usePathname()
  const status = useAssistantStatus()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<{ id: number; text: string } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const available = !!status
  useEffect(() => {
    if (!available) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "j") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    const onAsk = (e: Event) => {
      const text = (e as CustomEvent<{ message?: string }>).detail?.message
      if (typeof text !== "string" || !text.trim()) return
      setPending({ id: Date.now(), text })
      setOpen(true)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener(ASK_EVENT, onAsk)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener(ASK_EVENT, onAsk)
    }
  }, [available])

  if (!status) return null

  return (
    <>
      {/* Sits directly above the Support chat button (fixed bottom-5 right-5) */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Netily Assistant"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+J Meta+J"
        title="Netily Assistant (Ctrl+J)"
        className="group fixed bottom-[4.75rem] right-5 z-40 flex h-11 items-center gap-2 rounded-full border border-primary/25 bg-background pl-3 pr-3 text-sm font-semibold text-primary shadow-lg shadow-primary/15 outline-none transition hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
      >
        <Sparkles className="h-[18px] w-[18px] transition-transform group-hover:rotate-12 motion-reduce:transition-none" aria-hidden />
        <span className="hidden sm:inline">Assistant</span>
      </button>
      <AssistantPanel
        open={open}
        onOpenChange={setOpen}
        status={status}
        pathname={pathname}
        returnFocusRef={buttonRef}
        pendingQuestion={pending}
        onPendingQuestionSent={() => setPending(null)}
      />
    </>
  )
}
