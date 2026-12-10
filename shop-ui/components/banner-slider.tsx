"use client"

// Storefront hero slider. Banners are managed in the superadmin shop console
// (Banners tab); BannerSlide is also used there as the live preview, so what
// the editor shows is what the shop renders.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react"
import Link from "next/link"
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import type { ShopBanner } from "@/shop-ui/lib/shop-api"
import { HEADING_FONT } from "@/shop-ui/lib/shop-helpers"

const SLIDE_MS = 7000

export const BANNER_THEMES: Record<string, { label: string; from: string; to: string; accent: string; ink: string }> = {
  ocean: { label: "Ocean blue", from: "#0874cf", to: "#073f73", accent: "#8fd0ff", ink: "#075faa" },
  midnight: { label: "Midnight", from: "#1d2f39", to: "#0b1419", accent: "#7cc4ff", ink: "#17252d" },
  emerald: { label: "Emerald", from: "#168564", to: "#0b4a38", accent: "#8ee6c4", ink: "#0f6b50" },
  sunset: { label: "Sunset", from: "#c25a22", to: "#7a3311", accent: "#ffc79b", ink: "#9a4317" },
  violet: { label: "Violet", from: "#4a56c9", to: "#262f84", accent: "#c3c8ff", ink: "#3a45a8" },
}

const themeOf = (key: string) => BANNER_THEMES[key] || BANNER_THEMES.ocean
const isExternal = (href: string) => /^https?:\/\//.test(href)

function Cta({ banner, preview }: { banner: ShopBanner; preview?: boolean }) {
  const t = themeOf(banner.theme)
  const cls =
    "group/cta inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold shadow-lg shadow-black/15 outline-none transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent motion-reduce:transition-none motion-reduce:hover:translate-y-0"
  const inner = (
    <>
      {banner.ctaLabel || "Shop now"}
      <ArrowRight className="h-4 w-4 transition-transform group-hover/cta:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
    </>
  )
  if (preview) return <span className={cls} style={{ color: t.ink }}>{inner}</span>
  return isExternal(banner.ctaHref) ? (
    <a href={banner.ctaHref} target="_blank" rel="noopener noreferrer" className={cls} style={{ color: t.ink }}>{inner}</a>
  ) : (
    <Link href={banner.ctaHref || "/shop/catalog"} className={cls} style={{ color: t.ink }}>{inner}</Link>
  )
}

/** One banner. `preview` renders the button as plain text (used in the admin editor). */
export function BannerSlide({ banner, priority = false, preview = false }: { banner: ShopBanner; priority?: boolean; preview?: boolean }) {
  const t = themeOf(banner.theme)
  const photo = banner.layout === "photo" && !!banner.image

  const text = (
    <div className="relative z-10 max-w-xl">
      <div className="flex flex-wrap items-center gap-2">
        {banner.eyebrow && (
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.accent }} aria-hidden="true" />
            {banner.eyebrow}
          </span>
        )}
        {banner.badge && (
          <span className="rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: t.accent, color: t.ink }}>
            {banner.badge}
          </span>
        )}
      </div>
      <h2 className={`${HEADING_FONT} mt-4 text-balance text-[1.75rem] font-semibold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-[2.75rem]`}>
        {banner.title}
      </h2>
      {banner.subtitle && <p className="mt-3 max-w-lg text-pretty text-[15px] leading-7 text-white/85 sm:text-base">{banner.subtitle}</p>}
      <div className="mt-6 sm:mt-7">
        <Cta banner={banner} preview={preview} />
      </div>
    </div>
  )

  if (photo) {
    return (
      <div className="relative isolate flex h-full min-h-[22rem] items-end overflow-hidden rounded-3xl sm:min-h-[24rem] sm:items-center lg:min-h-[26rem]" style={{ backgroundColor: t.to }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={banner.image}
          alt={banner.imageAlt || ""}
          className="absolute inset-0 -z-10 h-full w-full object-cover"
          // Not lazy: off-screen slides sit sideways in a scroll track, where
          // lazy loading can leave them blank when they slide in. Few, small images.
          loading="eager"
          fetchPriority={priority ? "high" : "low"}
          decoding="async"
        />
        {/* Readability: dark at the text side, clear over the artwork */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/45 to-black/10 sm:bg-gradient-to-r sm:from-black/75 sm:via-black/40 sm:to-transparent" aria-hidden="true" />
        <div className="w-full p-6 sm:p-10 lg:p-14">{text}</div>
      </div>
    )
  }

  return (
    <div
      className="relative isolate grid h-full min-h-[22rem] items-center gap-6 overflow-hidden rounded-3xl p-6 sm:min-h-[24rem] sm:p-10 lg:min-h-[26rem] lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:p-14"
      style={{ backgroundImage: `linear-gradient(125deg, ${t.from} 0%, ${t.to} 100%)` }}
    >
      {/* Depth: soft glows and a dotted field, all decorative */}
      <div className="pointer-events-none absolute -right-24 -top-32 -z-10 h-96 w-96 rounded-full opacity-40 blur-3xl" style={{ backgroundColor: t.accent }} aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-25"
        aria-hidden="true"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.55) 1px, transparent 0)",
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(ellipse at 80% 50%, #000 10%, transparent 65%)",
          WebkitMaskImage: "radial-gradient(ellipse at 80% 50%, #000 10%, transparent 65%)",
        }}
      />
      {text}
      {banner.image && (
        <div className="relative mx-auto w-full max-w-[15rem] sm:max-w-xs lg:max-w-md">
          <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-3 rounded-[2rem] bg-white/15 ring-1 ring-inset ring-white/20" aria-hidden="true" />
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-black/30 ring-1 ring-black/5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={banner.image}
              alt={banner.imageAlt || ""}
              className="h-full w-full object-contain p-6 sm:p-8"
              loading="eager"
              fetchPriority={priority ? "high" : "low"}
              decoding="async"
            />
          </div>
        </div>
      )}
    </div>
  )
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  return reduced
}

export function BannerSlider({ banners }: { banners: ShopBanner[] }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [userPaused, setUserPaused] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [focused, setFocused] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const reduced = useReducedMotion()
  const count = banners.length
  const multi = count > 1
  const autoplay = multi && !reduced && !userPaused
  const running = autoplay && !hovering && !focused && !tabHidden

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden)
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [])

  const goTo = useCallback(
    (i: number) => {
      const track = trackRef.current
      if (!track || !count) return
      const next = (i + count) % count
      track.scrollTo({ left: next * track.clientWidth, behavior: reduced ? "auto" : "smooth" })
      setIndex(next)
    },
    [count, reduced],
  )

  // Keep the index in step with swipes and trackpad scrolling.
  const onScroll = () => {
    const track = trackRef.current
    if (!track || !track.clientWidth) return
    const i = Math.round(track.scrollLeft / track.clientWidth)
    if (i !== index && i >= 0 && i < count) setIndex(i)
  }

  // Re-align after a real width change (rotation, window resize) so a slide never sits half in view.
  const indexRef = useRef(index)
  indexRef.current = index
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let width = track.clientWidth
    const ro = new ResizeObserver(() => {
      if (track.clientWidth === width) return
      width = track.clientWidth
      track.scrollTo({ left: indexRef.current * width, behavior: "auto" })
    })
    ro.observe(track)
    return () => ro.disconnect()
  }, [])

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault()
      goTo(index + 1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      goTo(index - 1)
    }
  }

  if (!count) return null

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onKeyDown={multi ? onKeyDown : undefined}
    >
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={multi ? onScroll : undefined}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-live={running ? "off" : "polite"}
        >
          {banners.map((b, i) => {
            const active = i === index
            return (
              <div
                key={b.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${count}: ${b.title}`}
                aria-hidden={!active}
                inert={!active}
                className="w-full shrink-0 snap-start snap-always"
              >
                <BannerSlide banner={b} priority={i === 0} />
              </div>
            )
          })}
        </div>

        {multi && (
          <div className="mx-auto mt-3 flex w-fit items-center gap-1 rounded-full bg-[#17252d] p-1 text-white ring-1 ring-inset ring-white/15 sm:absolute sm:bottom-6 sm:right-6 sm:mt-0 sm:bg-black/35 sm:backdrop-blur-md">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              className="grid h-9 w-9 place-items-center rounded-full outline-none transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1.5 px-1" role="group" aria-label="Choose a slide">
              {banners.map((b, i) => {
                const active = i === index
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Slide ${i + 1}: ${b.title}`}
                    aria-current={active ? "true" : undefined}
                    className={`relative h-2 overflow-hidden rounded-full outline-none transition-all focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-black/40 motion-reduce:transition-none ${active ? "w-8 bg-white/30" : "w-2 bg-white/50 hover:bg-white/80"}`}
                  >
                    {active && (
                      <span
                        key={`${index}-${autoplay}`}
                        className="absolute inset-y-0 left-0 rounded-full bg-white"
                        style={
                          autoplay
                            ? { width: "100%", transformOrigin: "left", animation: `banner-progress ${SLIDE_MS}ms linear forwards`, animationPlayState: running ? "running" : "paused" }
                            : { width: "100%" }
                        }
                        onAnimationEnd={() => goTo(index + 1)}
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={() => goTo(index + 1)}
              className="grid h-9 w-9 place-items-center rounded-full outline-none transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Next slide"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {!reduced && (
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                className="grid h-9 w-9 place-items-center rounded-full outline-none transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
                aria-label={userPaused ? "Play slides" : "Pause slides"}
                aria-pressed={userPaused}
              >
                {userPaused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
          </div>
        )}
      </div>
      <style>{"@keyframes banner-progress { from { transform: scaleX(0) } to { transform: scaleX(1) } }"}</style>
    </section>
  )
}
