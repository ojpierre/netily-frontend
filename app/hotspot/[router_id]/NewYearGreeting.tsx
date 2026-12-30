"use client"

// Header line for the New Year captive portal themes (25 Midnight Countdown, 26 Resolutions).
// It follows the customer's own clock:
//   days before   -> "2 days to 2027"
//   last 24 hours -> "2027 in 05:12:33" (ticking every second)
//   from midnight -> "Happy New Year 2027" (through January)
// Before the first client render it shows a neutral line, so the server HTML never
// disagrees with the device clock.

import { useEffect, useState } from "react"
import { newYearFor } from "@/lib/seasonal-schedule"

const DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, "0")

function useClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    let timer: number
    const tick = () => {
      const d = new Date()
      setNow(d)
      const target = new Date(newYearFor(d), 0, 1).getTime()
      const left = target - d.getTime()
      // Every second in the last day, otherwise once a minute (cheap on old phones)
      const next = left > 0 && left <= DAY ? 1000 - d.getMilliseconds() : 60_000 - (d.getTime() % 60_000)
      timer = window.setTimeout(tick, next)
    }
    tick()
    return () => window.clearTimeout(timer)
  }, [])
  return now
}

export default function NewYearGreeting({ tone, align = "center" }: { tone: "night" | "dawn"; align?: "center" | "left" }) {
  const now = useClock()
  const ink = tone === "night" ? "text-[#f6e7b8]" : "text-[#9a3412]"
  const star = tone === "night" ? "text-[#e8c66a]" : "text-[#e8603c]"
  const wrap = `mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] ${ink} ${align === "left" ? "" : "justify-center"}`

  let text = "Here's to the new year"
  let timer: string | null = null
  let year = 0
  if (now) {
    year = newYearFor(now)
    const left = new Date(year, 0, 1).getTime() - now.getTime()
    if (now.getMonth() === 0 || left <= 0) {
      text = `Happy New Year ${now.getMonth() === 0 ? now.getFullYear() : year}`
    } else if (left <= DAY) {
      const s = Math.floor(left / 1000)
      timer = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
      text = `${year} in`
    } else {
      const days = Math.ceil(left / DAY)
      text = `${days} ${days === 1 ? "day" : "days"} to ${year}`
    }
  }

  return (
    <p className={wrap}>
      <span aria-hidden="true" className={star}>✦</span>
      {timer ? (
        <span>
          {text}{" "}
          {/* the ticking digits are left out of screen-reader updates; the label says what it is */}
          <span role="timer" aria-live="off" aria-label={`Time left until ${year}`} className="font-mono tabular-nums tracking-[0.12em]">
            {timer}
          </span>
        </span>
      ) : (
        <span>{text}</span>
      )}
      <span aria-hidden="true" className={star}>✦</span>
    </p>
  )
}
