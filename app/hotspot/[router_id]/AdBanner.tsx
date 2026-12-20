"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { BannerSlide } from "./HotspotClientView"

const SLIDE_MS = 5000

export default function AdBanner({ slides, className = "" }: { slides: BannerSlide[]; className?: string }) {
  const [index, setIndex] = useState(0)
  const touchX = useRef<number | null>(null)
  const count = slides.length
  const i = count ? index % count : 0

  useEffect(() => {
    if (count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setTimeout(() => setIndex((n) => (n + 1) % count), SLIDE_MS)
    return () => clearTimeout(t)
  }, [index, count])

  useEffect(() => {
    if (count < 2) return
    const next = slides[(i + 1) % count]
    if (next.media_type === "IMAGE") new Image().src = next.media_url
  }, [i, count, slides])

  if (!count) return null
  const slide = slides[i]
  const go = (d: number) => setIndex((n) => (n + d + count) % count)
  const media = slide.media_type === "VIDEO" ? (
    <video key={slide.id} src={slide.media_url} className="h-full w-full object-cover" autoPlay muted loop playsInline />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={slide.id} src={slide.media_url} alt={slide.name} className="h-full w-full object-cover" draggable={false} />
  )

  return (
    <div className={`relative aspect-[2/1] w-full overflow-hidden bg-black/10 ${className}`}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (touchX.current === null || count < 2) return
        const dx = e.changedTouches[0].clientX - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
      }} aria-roledescription="carousel" aria-label="Sponsored">
      {slide.target_url ? <a href={slide.target_url} target="_blank" rel="noopener noreferrer" className="block h-full w-full">{media}</a> : media}
      {count > 1 && <>
        <button type="button" onClick={() => go(-1)} aria-label="Previous" className="absolute left-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded bg-black/35 text-white"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" onClick={() => go(1)} aria-label="Next" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded bg-black/35 text-white"><ChevronRight className="h-5 w-5" /></button>
        <div className="pointer-events-none absolute bottom-1.5 left-0 right-0 flex justify-center gap-1.5" aria-hidden="true">
          {slides.map((s, k) => <span key={s.id} className={`h-1.5 rounded-full transition-all ${k === i ? "w-4 bg-white" : "w-1.5 bg-white/50"}`} />)}
        </div>
      </>}
    </div>
  )
}
