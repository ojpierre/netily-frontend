"use client"

// "Resolutions" plan picker (template 26, New Year).
// The plans are a hand-kept list on a ruled notepad: "My 2027 Wi-Fi resolutions".
// Tap a line and a pen ticks its box and a highlighter swipes behind it; the button under
// the pad then buys that plan. Two steps on purpose, like Advent Calendar and Spotlight:
// people can compare lines without opening the payment sheet.
// The popular plan wears a "Top pick" sticker. Text contrast on the paper is >= 4.5:1.

import { useEffect, useMemo, useState } from "react"
import { PartyPopper, Sparkles } from "lucide-react"
import type { HotspotPlan } from "./HotspotClientView"
import { newYearFor } from "@/lib/seasonal-schedule"

const RES_CSS = `
.cp-res-tick{stroke-dasharray:1;stroke-dashoffset:1}
.cp-res-on .cp-res-tick{stroke-dashoffset:0;transition:stroke-dashoffset .35s cubic-bezier(.6,0,.3,1) .05s}
.cp-res-mark{transform:scaleX(0);transform-origin:0 50%}
.cp-res-on .cp-res-mark{transform:scaleX(1);transition:transform .45s cubic-bezier(.22,1,.36,1)}
@keyframes cp-res-cta{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.cp-res-cta-in{animation:cp-res-cta .35s cubic-bezier(.22,1,.36,1) both}
@media (prefers-reduced-motion:reduce){
.cp-res-on .cp-res-tick,.cp-res-on .cp-res-mark{transition:none}
.cp-res-cta-in{animation:none}
}
`

// Paper with a red margin line just right of the tick boxes (each row draws its own ruled line)
const PAPER =
  "bg-[#fffdf7] [background-image:linear-gradient(90deg,transparent_46px,rgba(232,96,60,0.35)_46px,rgba(232,96,60,0.35)_47.5px,transparent_47.5px)]"

export default function ResolutionPlans({
  plans,
  formatPrice,
  hideSpeed,
  onPay,
}: {
  plans: HotspotPlan[]
  formatPrice: (plan: HotspotPlan) => string
  hideSpeed?: boolean
  onPay: (plan: HotspotPlan) => void
}) {
  const [pickedId, setPickedId] = useState<string | null>(null)
  const year = useMemo(() => newYearFor(new Date()), [])

  // Plans can change (e.g. switching to TV plans): drop a pick that no longer exists
  useEffect(() => {
    if (pickedId && !plans.some((p) => p.id === pickedId)) setPickedId(null)
  }, [plans, pickedId])

  if (plans.length === 0) return null
  const chosen = plans.find((p) => p.id === pickedId) || null

  return (
    <div className="relative">
      <style>{RES_CSS}</style>

      {/* The notepad: a binding strip with rings, then the ruled page */}
      <div className="relative overflow-hidden rounded-[22px] shadow-[0_24px_50px_-24px_rgba(154,52,18,0.45)] ring-1 ring-[#f0dcc8]">
        <div className="relative flex h-7 items-center justify-center gap-5 bg-[#1f2a44]" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="h-3 w-3 rounded-full bg-[#fff4e8] shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]" />
          ))}
        </div>

        <div className={`${PAPER} pb-3 pt-4`}>
          <div className="border-b border-[#e4e8f1] pb-3 pl-[60px] pr-4">
            <p className="font-[Georgia,'Times_New_Roman',serif] text-[22px] italic leading-tight text-[#1f2a44]">
              My {year} Wi-Fi resolutions
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#5b6478]">Tick one to choose your plan</p>
          </div>

          <div role="radiogroup" aria-label="Choose a plan">
            {plans.map((plan) => {
              const on = plan.id === pickedId
              const price = formatPrice(plan)
              const data = plan.limitation_type !== "UNLIMITED" && plan.data_limit_value ? plan.data_limit_display : "Unlimited data"
              const speed = plan.download_speed ? `${plan.download_speed} ${plan.speed_unit || "Mbps"}` : plan.speed_display || ""
              const detail = [plan.duration_display, data, !hideSpeed && speed ? speed : ""].filter(Boolean).join(" · ")
              return (
                <button
                  key={plan.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPickedId(on ? null : plan.id)}
                  aria-label={`${plan.name}, ${price}${detail ? `, ${detail}` : ""}${plan.is_popular ? ", top pick" : ""}`}
                  className={`relative flex min-h-[64px] w-full items-center gap-3 border-b border-[#e4e8f1] py-2.5 pl-3 pr-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c2410c] ${
                    on ? "cp-res-on bg-[#fff1e6]/60" : "hover:bg-[#fff6ee]/70"
                  }`}
                >
                  {/* the box, ticked by pen */}
                  <span
                    aria-hidden="true"
                    className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border-2 ${on ? "border-[#c2410c] bg-white" : "border-[#9aa3b8] bg-white"}`}
                  >
                    <svg viewBox="0 0 24 24" className="absolute -left-0.5 -top-1 h-7 w-7 overflow-visible">
                      <path className="cp-res-tick" pathLength={1} d="M4 12.5l5 5L21 4" fill="none" stroke="#c2410c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>

                  <span className="min-w-0 flex-1 pl-2.5">
                    <span className="relative inline-block max-w-full">
                      {/* highlighter swipe */}
                      <span aria-hidden="true" className="cp-res-mark absolute -inset-x-1 bottom-0.5 top-2 -rotate-1 rounded-sm bg-[#ffd65a]/60" />
                      <span className="relative block truncate text-[15px] font-semibold text-[#1f2a44]">{plan.name}</span>
                    </span>
                    {detail && <span className="block truncate text-[12px] text-[#5b6478]">{detail}</span>}
                  </span>

                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {plan.is_popular && (
                      <span className="-rotate-3 rounded-md bg-[#1f9e95] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm">
                        ★ Top pick
                      </span>
                    )}
                    <span className={`rounded-lg px-2 py-1 text-sm font-bold tabular-nums ${on ? "bg-[#c2410c] text-white" : "bg-[#1f2a44] text-white"}`}>{price}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Buy the ticked line */}
      <div className="mt-4 min-h-[56px]" aria-live="polite">
        {chosen ? (
          <button
            key={chosen.id}
            type="button"
            onClick={() => onPay(chosen)}
            className="cp-res-cta-in flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#c2410c] text-base font-bold text-white shadow-[0_14px_30px_-12px_rgba(194,65,12,0.7)] transition-transform hover:bg-[#a3360a] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f2a44] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fff3e6]"
          >
            <PartyPopper className="h-5 w-5" aria-hidden="true" />
            Get {chosen.name} · {formatPrice(chosen)}
          </button>
        ) : (
          <p className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-dashed border-[#d9b9a0] bg-white/50 text-sm text-[#5b4636]">
            <Sparkles className="h-4 w-4 text-[#e8603c]" aria-hidden="true" />
            Tick a resolution to choose your plan
          </p>
        )}
      </div>
    </div>
  )
}
