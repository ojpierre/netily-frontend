"use client"

// A quiet "ask anything" field for the dashboard greeting card. The card greets
// you; this is the natural next step. It renders nothing unless the assistant is
// enabled for this workspace and role, and hands the question to the assistant
// panel (owned by AssistantLauncher) through askAssistant().
import { useEffect, useId, useRef, useState } from "react"
import { ArrowUp, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { askAssistant, useAssistantStatus } from "./assistant-bus"

const ROTATE_MS = 4500
const MAX_CHARS = 2000

export function GreetingAskBar({ className }: { className?: string }) {
  const status = useAssistantStatus()
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState("")
  const [focused, setFocused] = useState(false)
  const [index, setIndex] = useState(0)
  const [reduceMotion, setReduceMotion] = useState(false)

  const suggestions = status?.suggestions?.length ? status.suggestions : ["What should I focus on today?"]
  const suggestion = suggestions[index % suggestions.length]

  useEffect(() => {
    setReduceMotion(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  }, [])

  // Cycle example questions while the field is idle; hold still while the user is in it.
  useEffect(() => {
    if (!status || reduceMotion || focused || value || suggestions.length < 2) return
    const t = window.setInterval(() => setIndex((i) => i + 1), ROTATE_MS)
    return () => window.clearInterval(t)
  }, [status, reduceMotion, focused, value, suggestions.length])

  if (!status) return null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    // An empty submit asks the example on show, so a glance and Enter is enough.
    askAssistant(value.trim() || suggestion)
    setValue("")
    inputRef.current?.blur()
  }

  return (
    <form role="search" aria-label="Ask the Netily Assistant" onSubmit={submit} className={cn("mx-auto w-full max-w-md", className)}>
      <div
        className={cn(
          "relative flex h-11 items-center gap-2.5 rounded-full border border-border/60 bg-background/50 pl-4 pr-1.5 text-left shadow-sm backdrop-blur-sm transition-[border-color,background-color,box-shadow] duration-200 motion-reduce:transition-none",
          "hover:border-border focus-within:border-primary/40 focus-within:bg-background focus-within:shadow-md focus-within:shadow-primary/5",
        )}
      >
        <Sparkles className="h-4 w-4 shrink-0 text-primary/70" aria-hidden />
        <label htmlFor={id} className="sr-only">
          Ask the Netily Assistant
        </label>
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            id={id}
            value={value}
            maxLength={MAX_CHARS}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={suggestion}
            autoComplete="off"
            enterKeyHint="send"
            className="h-9 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-transparent"
          />
          {/* Visible, animated stand-in for the placeholder (the real one stays for screen readers). */}
          {!value && (
            <span
              key={suggestion}
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center truncate text-sm text-muted-foreground/70 animate-in fade-in slide-in-from-bottom-1 duration-500 motion-reduce:animate-none"
            >
              <span className="truncate">
                <span className="text-muted-foreground/50">Ask </span>
                {suggestion}
              </span>
            </span>
          )}
        </div>
        <button
          type="submit"
          aria-label={value.trim() ? "Ask the assistant" : `Ask: ${suggestion}`}
          title={value.trim() ? "Ask (Enter)" : "Ask this (Enter)"}
          className={cn(
            "grid h-8 w-8 shrink-0 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
            value.trim() ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground",
          )}
        >
          <ArrowUp className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </form>
  )
}
