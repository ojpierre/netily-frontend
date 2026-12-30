"use client"

import { useId, type CSSProperties } from "react"
import { cn } from "@/lib/utils"
import { useColorTheme, type ColorTheme } from "@/components/theme-provider"
import { lightStrings, pineRow, rooftops } from "@/lib/festive-art"
import { burstRays, burstTips, bursts, confetti, skyline } from "@/lib/new-year-art"

/*
 * Ambient background for the motion themes (including the Christmas and New Year ones). Purely decorative:
 * fixed behind the admin shell, aria-hidden, no pointer events, and only
 * transform / opacity / stroke-dashoffset animations so it stays cheap.
 * Styling and reduced-motion / paused handling live in globals.css (.nm-*).
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>

const FIBRE_STRANDS = [
  { d: "M-60 170 C 280 110 520 250 820 195 S 1250 115 1500 165", dur: 9, delay: -1 },
  { d: "M-60 330 C 250 385 560 275 860 340 S 1240 420 1500 355", dur: 12, delay: -6 },
  { d: "M-60 520 C 340 465 610 600 900 535 S 1300 465 1500 520", dur: 10, delay: -3 },
  { d: "M-60 700 C 290 760 620 640 940 700 S 1280 785 1500 720", dur: 14, delay: -9 },
  { d: "M-60 835 C 360 795 700 885 1000 830 S 1320 785 1500 815", dur: 11, delay: -5 },
  { d: "M1040 -60 C 990 200 1130 420 1080 640 S 1010 860 1060 960", dur: 13, delay: -2 },
]

const FIBRE_NODES = [
  { cx: 820, cy: 195, delay: 0 },
  { cx: 1086, cy: 340, delay: -1.2 },
  { cx: 900, cy: 535, delay: -2.4 },
  { cx: 1078, cy: 700, delay: -0.6 },
]

const AIRWAVE_SOURCES = [
  { x: "84%", y: "16%", size: "62vmax" },
  { x: "38%", y: "96%", size: "54vmax" },
]

const PACKET_LANES_X = [
  { row: 4, dur: 9, delay: -2, tone: "primary" },
  { row: 9, dur: 13, delay: -7, tone: "accent" },
  { row: 13, dur: 8, delay: -4, tone: "primary" },
  { row: 18, dur: 11, delay: -1, tone: "accent" },
  { row: 22, dur: 15, delay: -10, tone: "primary" },
  { row: 27, dur: 10, delay: -6, tone: "accent" },
]

const PACKET_LANES_Y = [
  { col: 16, dur: 12, delay: -3, tone: "accent" },
  { col: 29, dur: 9, delay: -8, tone: "primary" },
  { col: 41, dur: 14, delay: -1, tone: "accent" },
  { col: 53, dur: 11, delay: -5, tone: "primary" },
]

const PACKET_NODES = [
  { col: 16, row: 9, delay: 0 },
  { col: 29, row: 18, delay: -1.6 },
  { col: 41, row: 4, delay: -0.8 },
  { col: 53, row: 22, delay: -2.4 },
  { col: 29, row: 27, delay: -3.2 },
]

function FibreBackdrop() {
  return (
    <svg className="nm-fibre" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      {FIBRE_STRANDS.map((strand, index) => (
        <g key={index}>
          <path className="nm-fibre-strand" d={strand.d} />
          <path
            className="nm-fibre-glow"
            d={strand.d}
            pathLength={100}
            style={{ "--nm-dur": `${strand.dur}s`, "--nm-delay": `${strand.delay}s` } as Vars}
          />
          <path
            className="nm-fibre-pulse"
            d={strand.d}
            pathLength={100}
            style={{ "--nm-dur": `${strand.dur}s`, "--nm-delay": `${strand.delay}s` } as Vars}
          />
        </g>
      ))}
      {FIBRE_NODES.map((node, index) => (
        <g key={index}>
          <circle className="nm-fibre-halo" cx={node.cx} cy={node.cy} r={14} style={{ "--nm-delay": `${node.delay}s` } as Vars} />
          <circle className="nm-fibre-node" cx={node.cx} cy={node.cy} r={3.5} />
        </g>
      ))}
    </svg>
  )
}

function AirwaveBackdrop() {
  return (
    <>
      {AIRWAVE_SOURCES.map((source, index) => (
        <div
          key={index}
          className="nm-air-source"
          style={{ "--nm-x": source.x, "--nm-y": source.y, "--nm-size": source.size, "--nm-offset": `${index * -2.2}s` } as Vars}
        >
          {[0, 1, 2, 3].map((ring) => (
            <span key={ring} className="nm-air-ring" style={{ "--nm-ring": ring } as Vars} />
          ))}
          <span className="nm-air-core" />
        </div>
      ))}
    </>
  )
}

function PacketBackdrop() {
  return (
    <div className="nm-packet-grid">
      {PACKET_LANES_X.map((lane, index) => (
        <span
          key={`x${index}`}
          className={cn("nm-packet nm-packet-x", lane.tone === "accent" && "nm-packet-accent")}
          style={{ "--nm-row": lane.row, "--nm-dur": `${lane.dur}s`, "--nm-delay": `${lane.delay}s` } as Vars}
        />
      ))}
      {PACKET_LANES_Y.map((lane, index) => (
        <span
          key={`y${index}`}
          className={cn("nm-packet nm-packet-y", lane.tone === "accent" && "nm-packet-accent")}
          style={{ "--nm-col": lane.col, "--nm-dur": `${lane.dur}s`, "--nm-delay": `${lane.delay}s` } as Vars}
        />
      ))}
      {PACKET_NODES.map((node, index) => (
        <span
          key={`n${index}`}
          className="nm-packet-node"
          style={{ "--nm-col": node.col, "--nm-row": node.row, "--nm-delay": `${node.delay}s` } as Vars}
        />
      ))}
    </div>
  )
}

// ── Christmas ────────────────────────────────────────────────────

const BACK_PINES = pineRow(16, 240, 60, 110, 5)
const FRONT_PINES = pineRow(10, 240, 85, 150, 13)

function EvergreenBackdrop() {
  return (
    <>
      <div className="nm-snow-sway">
        <div className="nm-snow nm-snow-far" />
      </div>
      <svg className="nm-pines" viewBox="0 0 1000 240" preserveAspectRatio="xMidYMax slice">
        <path className="nm-pines-back" d={BACK_PINES} />
        <path className="nm-pines-front" d={FRONT_PINES} />
        <path className="nm-pines-snow" d="M0 228 C 180 216 330 236 520 224 S 850 214 1000 226 V240 H0Z" />
      </svg>
      <div className="nm-snow-sway">
        <div className="nm-snow nm-snow-mid" />
        <div className="nm-snow nm-snow-near" />
      </div>
    </>
  )
}

// Classic bulb colours: red, gold, green, blue
const BULB_TONES = ["oklch(0.62 0.22 25)", "oklch(0.84 0.15 85)", "oklch(0.64 0.16 150)", "oklch(0.68 0.15 245)"]

// Hung from the top edge: the loops dip just below the floating header, so the lowest
// bulbs show in the gap above the page content instead of hiding behind cards.
const LIGHT_STRINGS = lightStrings([
  { anchors: [-80, 560, 1180, 1520], y: -14, sag: 104, perSpan: 13 },
  { anchors: [-80, 260, 880, 1520], y: -24, sag: 110, perSpan: 12 },
])

const BOKEH = [
  { x: "72%", y: "38%", size: 120, dur: 19, delay: -2, red: false },
  { x: "88%", y: "62%", size: 90, dur: 23, delay: -9, red: true },
  { x: "56%", y: "74%", size: 150, dur: 27, delay: -14, red: false },
  { x: "30%", y: "56%", size: 80, dur: 21, delay: -6, red: true },
  { x: "18%", y: "82%", size: 130, dur: 25, delay: -17, red: false },
]

function FairyLightsBackdrop() {
  // Unique gradient ids: the backdrop can render more than once (Settings previews + the shell)
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  return (
    <>
      {BOKEH.map((b, i) => (
        <span
          key={i}
          className={cn("nm-bokeh", b.red && "nm-bokeh-red")}
          style={{ left: b.x, top: b.y, width: b.size, height: b.size, "--nm-dur": `${b.dur}s`, "--nm-delay": `${b.delay}s` } as Vars}
        />
      ))}
      <svg className="nm-lights" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMin slice">
        <defs>
          {BULB_TONES.map((tone, i) => (
            <radialGradient key={i} id={`${uid}-glow-${i}`}>
              <stop offset="0%" stopColor={tone} stopOpacity={0.9} />
              <stop offset="45%" stopColor={tone} stopOpacity={0.35} />
              <stop offset="100%" stopColor={tone} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        {LIGHT_STRINGS.map((string, s) => (
          <g key={s}>
            <path className="nm-light-wire" d={string.d} />
            {string.bulbs.map((bulb, i) => (
              <g key={i} transform={`translate(${bulb.x} ${bulb.y}) rotate(${bulb.angle})`}>
                <circle
                  className="nm-bulb-glow"
                  cx={0}
                  cy={10}
                  r={16}
                  fill={`url(#${uid}-glow-${bulb.tone})`}
                  style={{ "--nm-dur": `${bulb.dur}s`, "--nm-delay": `${bulb.delay}s` } as Vars}
                />
                <rect className="nm-bulb-cap" x={-2.6} y={0.5} width={5.2} height={4} rx={1} />
                <ellipse
                  className="nm-bulb"
                  cx={0}
                  cy={10}
                  rx={4.2}
                  ry={6.4}
                  fill={BULB_TONES[bulb.tone]}
                  style={{ "--nm-dur": `${bulb.dur}s`, "--nm-delay": `${bulb.delay}s` } as Vars}
                />
              </g>
            ))}
          </g>
        ))}
      </svg>
    </>
  )
}

// ── Gnome Village ────────────────────────────────────────────────

/** One gnome, drawn standing on its feet at (0, 0). Colours come from theme tokens. */
function GnomeFigure({ hat, coat }: { hat: 1 | 2 | 3 | 4; coat: 1 | 2 | 3 }) {
  return (
    <>
      <path className="nm-gnome-coat" style={{ fill: `var(--nm-coat-${coat})` }} d="M-30 0C-31-28-22-50 0-52C22-50 31-28 30 0Z" />
      <path className="nm-gnome-beard" d="M-23-50C-30-34-18-6 0-2C18-6 30-34 23-50Z" />
      <g className="nm-gnome-hat">
        <path style={{ fill: `var(--nm-hat-${hat})` }} d="M-27-48C-24-86-14-122 6-150C2-122 18-88 27-48Q0-40-27-48Z" />
        <path className="nm-gnome-band" d="M-27-48Q0-40 27-48L26.2-55Q0-47-26.2-55Z" />
      </g>
      <ellipse className="nm-gnome-nose" cx={0} cy={-45} rx={8.5} ry={7.5} />
    </>
  )
}

const GNOMES: { x: number; s: number; hat: 1 | 2 | 3; coat: 1 | 2 | 3; dur: number; delay: number; hop?: boolean }[] = [
  { x: 214, s: 1.12, hat: 1, coat: 1, dur: 5.2, delay: -1.3 },
  { x: 318, s: 0.92, hat: 2, coat: 2, dur: 4.4, delay: -3.1 },
  { x: 408, s: 0.72, hat: 3, coat: 3, dur: 3.8, delay: -0.4, hop: true },
]

function pine(x: number, base: number, h: number) {
  const w = h * 0.36
  let d = ""
  for (let t = 0; t < 3; t++) {
    const top = base - h + t * h * 0.24
    const bottom = base - h + h * (0.42 + t * 0.24)
    const tw = w * (0.55 + t * 0.25)
    d += `M${x} ${top}L${x + tw} ${bottom}L${x - tw} ${bottom}Z`
  }
  return d + `M${x - 4} ${base - h * 0.12}h8V${base}h-8Z`
}

const GNOME_PINES = pine(262, 216, 150) + pine(470, 214, 104) + pine(66, 214, 84)

function Toadstool({ x, s }: { x: number; s: number }) {
  return (
    <g transform={`translate(${x} 216) scale(${s})`}>
      <path className="nm-toad-stem" d="M-6 0C-7-10-5-20-4-25H4C5-20 7-10 6 0Z" />
      <path className="nm-toad-cap" d="M-22-23C-20-43 20-43 22-23Q0-18-22-23Z" />
      <circle className="nm-toad-dot" cx={-9} cy={-31} r={3} />
      <circle className="nm-toad-dot" cx={6} cy={-35} r={2.4} />
      <circle className="nm-toad-dot" cx={14} cy={-27} r={2} />
    </g>
  )
}

function GnomeVillageBackdrop() {
  return (
    <>
      <div className="nm-snow-sway">
        <div className="nm-snow nm-snow-far" />
        <div className="nm-snow nm-snow-near" />
      </div>
      <svg className="nm-ground" viewBox="0 0 1000 40" preserveAspectRatio="none">
        <path d="M0 40V20C150 10 300 24 500 15S850 9 1000 18V40Z" />
      </svg>
      <svg className="nm-gnomes" viewBox="0 0 560 230">
        <path className="nm-gnome-pines" d={GNOME_PINES} />
        {/* The shy one: pops up from behind the snow bank to check on you */}
        <g transform="translate(128 232) scale(0.84)">
          <g className="nm-gnome-peek">
            <GnomeFigure hat={4} coat={3} />
          </g>
        </g>
        <path className="nm-gnome-drift" d="M70 230C84 196 150 190 186 230Z" />
        <Toadstool x={38} s={0.9} />
        {GNOMES.map((g, i) => (
          <g key={i} transform={`translate(${g.x} 222) scale(${g.s})`}>
            <ellipse className="nm-gnome-shadow" cx={0} cy={0} rx={30} ry={4.5} />
            <g className={cn("nm-gnome", g.hop && "nm-gnome-hop")} style={{ "--nm-dur": `${g.dur}s`, "--nm-delay": `${g.delay}s` } as Vars}>
              <GnomeFigure hat={g.hat} coat={g.coat} />
            </g>
          </g>
        ))}
        {/* a little heart floats up now and then */}
        <g transform="translate(300 128)">
          <path className="nm-heart" d="M0 5C-7-1-9-6-5-8.5C-2.5-10 0-8 0-6.5C0-8 2.5-10 5-8.5C9-6 7-1 0 5Z" />
        </g>
        <Toadstool x={506} s={1.1} />
        <path className="nm-gnome-drift" d="M0 230V216C60 207 120 218 190 212C260 206 330 218 400 211C470 205 520 215 560 210V230Z" />
      </svg>
    </>
  )
}

// ── Sleigh Ride ──────────────────────────────────────────────────

const FRONT_HOUSES = rooftops(200, 9)
const BACK_HOUSES = rooftops(172, 4, 0.74)

/** Leaping reindeer silhouette, facing right, centred on its body. */
function Reindeer() {
  return (
    <>
      <path d="M-26-2C-26-9-14-11 0-10C10-10 16-12 20-16L27-24C29-27 33-27 35-25L42-21C44-20 44-17 42-16L33-15C29-11 26-6 24 0C22 6 14 9 4 9C-8 10-20 9-24 5C-27 3-27 0-26-2ZM28-25L24-31L31-27Z" />
      <path className="nm-reindeer-line" d="M30-26C28-34 24-40 18-46M26-37L32-43M22-41L19-48M32-26C33-32 37-36 41-40M36-35L40-31M18 6L28 10L36 8M13 7L21 14L29 15M-18 6L-30 10L-40 8M-22 4L-34 4L-44 0M-26-3L-31-8" />
    </>
  )
}

const REINDEER = [
  { x: 196, y: 70, delay: 0 },
  { x: 276, y: 61, delay: -0.22 },
  { x: 356, y: 51, delay: -0.11 },
]

const TRAIL = [
  { x: 52, y: 92, s: 1.1 },
  { x: 38, y: 98, s: 0.9 },
  { x: 26, y: 102, s: 1 },
  { x: 15, y: 108, s: 0.7 },
  { x: 6, y: 111, s: 0.55 },
  { x: 44, y: 106, s: 0.5 },
  { x: 22, y: 94, s: 0.45 },
]

const SPARKLE = "M0-5L1.2-1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2-1.2Z"

function SleighRideBackdrop() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  return (
    <>
      <div className="nm-stars" />
      <div className="nm-stars nm-stars-b" />
      <div className="nm-moon" />
      <div className="nm-sleigh-track">
        <svg className="nm-sleigh" viewBox="0 0 420 130">
          {TRAIL.map((t, i) => (
            <path
              key={i}
              className="nm-trail"
              d={SPARKLE}
              transform={`translate(${t.x} ${t.y}) scale(${t.s * 1.6})`}
              style={{ "--nm-delay": `${-i * 0.23}s` } as Vars}
            />
          ))}
          <g className="nm-sleigh-body">
            {/* reins from Santa's hands to the lead reindeer */}
            <path className="nm-reins" d="M80 76Q220 74 372 44" />
            <g transform="translate(76 86)">
              {/* sack, Santa, sleigh body and runner */}
              <path d="M-40 0C-47-13-38-28-29-23C-25-20-23-10-25 0Z" />
              <circle cx={-12} cy={-7} r={12.5} />
              <circle cx={-8} cy={-22} r={6.2} />
              <path d="M-14-25L-2-27L-21-38Z" />
              <circle cx={-22} cy={-38} r={2.6} />
              <path d="M-52 12H30C40 12 44 4 42-6L36-4C34 0 30 2 24 2H-30C-36 2-40-8-44-20C-48-25-57-20-54-14Z" />
              <path className="nm-reindeer-line" d="M-6-10L6-10M-50 22H40C52 22 56 14 52 8M-36 22L-34 12M20 22L22 12" />
            </g>
            {REINDEER.map((r, i) => (
              <g key={i} transform={`translate(${r.x} ${r.y})`}>
                <g className="nm-reindeer" style={{ "--nm-delay": `${r.delay}s` } as Vars}>
                  <Reindeer />
                </g>
              </g>
            ))}
          </g>
        </svg>
      </div>
      <div className="nm-snow-sway">
        <div className="nm-snow nm-snow-far" />
      </div>
      <svg className="nm-roofs" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id={`${uid}-smoke`}>
            <stop offset="0%" style={{ stopColor: "var(--nm-smoke)" }} />
            <stop offset="100%" style={{ stopColor: "var(--nm-smoke)", stopOpacity: 0 }} />
          </radialGradient>
        </defs>
        <g className="nm-roofs-back">
          {BACK_HOUSES.map((h, i) => (
            <g key={i}>
              <path className="nm-house" d={h.body} />
              <path className="nm-roof" d={h.roof} />
              <path className="nm-roof-snow" d={h.snow} />
            </g>
          ))}
        </g>
        {FRONT_HOUSES.map((h, i) => (
          <g key={i}>
            {h.chimney &&
              [0, 1, 2].map((k) => (
                <circle
                  key={k}
                  className="nm-smoke"
                  cx={h.chimney!.x}
                  cy={h.chimney!.y - 4}
                  r={8}
                  fill={`url(#${uid}-smoke)`}
                  style={{ "--nm-delay": `${-k * 1.6 - i * 0.7}s` } as Vars}
                />
              ))}
            <path className="nm-house" d={h.body} />
            <path className="nm-roof" d={h.roof} />
            <path className="nm-roof-snow" d={h.snow} />
            {h.windows.map((w, k) => (
              <rect
                key={k}
                className={cn("nm-window", w.blink && "nm-window-blink")}
                x={w.x}
                y={w.y}
                width={w.w}
                height={w.h}
                rx={1.5}
                style={{ "--nm-delay": `${w.delay}s` } as Vars}
              />
            ))}
          </g>
        ))}
        <path className="nm-roofs-ground" d="M0 200V194C200 190 400 196 600 192S900 190 1000 193V200Z" />
      </svg>
    </>
  )
}

// ── New Year ───────────────────────────────────────────────────────────────

const NY_BURSTS = bursts(6, 2027).map((b) => ({ ...b, d: burstRays(b.rays), tips: burstTips(b.rays) }))
const NY_SKY_FRONT = skyline(170, 31)
const NY_SKY_BACK = skyline(140, 7, 1.25)

/** Midnight Fireworks: bursts blooming over a city skyline, with lit windows and rooftop beacons. */
function MidnightFireworksBackdrop() {
  return (
    <>
      <div className="nm-ny-stars" />
      {NY_BURSTS.map((b, i) => (
        <div
          key={i}
          className="nm-burst"
          data-tone={b.tone}
          style={{ left: `${b.x}%`, top: `${b.y}%`, "--nm-size": `${b.size * 2}px`, "--nm-dur": `${b.dur}s`, "--nm-delay": `${b.delay}s` } as Vars}
        >
          <span className="nm-burst-trail" />
          <svg className="nm-burst-bloom" viewBox="-1 -1 2 2">
            <path className="nm-burst-glow" d={b.d} />
            <path className="nm-burst-rays" d={b.d} />
          </svg>
          <svg className="nm-burst-glitter" viewBox="-1 -1 2 2">
            {b.tips.map((t, k) => (
              <circle key={k} cx={t.x.toFixed(3)} cy={t.y.toFixed(3)} r={0.035} />
            ))}
          </svg>
        </div>
      ))}
      <svg className="nm-skyline" viewBox="0 0 1000 170" preserveAspectRatio="xMidYMax slice">
        <path className="nm-skyline-back" d={NY_SKY_BACK.d} transform="translate(0 30)" />
        <path className="nm-skyline-front" d={NY_SKY_FRONT.d} />
        {NY_SKY_FRONT.windows.map((w, i) => (
          <rect
            key={i}
            className={cn("nm-sky-window", w.blink && "nm-sky-window-blink")}
            x={w.x}
            y={w.y}
            width={w.w}
            height={w.h}
            rx={0.8}
            style={{ "--nm-delay": `${w.delay}s` } as Vars}
          />
        ))}
        {NY_SKY_FRONT.beacons.map((b, i) => (
          <g key={i}>
            <path className="nm-sky-aerial" d={`M${b.x} ${b.y + 9}V${b.y + 2}`} />
            <circle className="nm-sky-beacon" cx={b.x} cy={b.y} r={1.8} style={{ "--nm-delay": `${b.delay}s` } as Vars} />
          </g>
        ))}
      </svg>
    </>
  )
}

const DAWN_CONFETTI = confetti(28, 11, 1.35)
const DAWN_CONFETTI_FAR = confetti(18, 47, 0.9)

/** Confetti Dawn: the first sun of the year rising behind soft hills, with confetti tumbling down. */
function ConfettiDawnBackdrop() {
  const piece = (p: (typeof DAWN_CONFETTI)[number], i: number) => (
    <span
      key={i}
      className="nm-confetti"
      data-tone={p.tone}
      data-shape={p.shape}
      style={{
        left: `${p.x}%`,
        width: `${p.w}px`,
        height: `${p.h}px`,
        "--nm-dur": `${p.dur}s`,
        "--nm-delay": `${p.delay}s`,
        "--nm-drift": `${p.drift}px`,
        "--nm-spin": p.spin,
        // where the piece rests when motion is reduced
        "--nm-still": `${Math.round((-p.delay / 18) * 80) + 4}%`,
      } as Vars}
    />
  )
  return (
    <>
      <div className="nm-dawn-sky" />
      <div className="nm-dawn-sun" />
      <div className="nm-confetti-field nm-confetti-far">{DAWN_CONFETTI_FAR.map(piece)}</div>
      <svg className="nm-dawn-hills" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">
        <path className="nm-hill-back" d="M0 120C140 92 260 104 380 118S640 86 780 96 940 118 1000 108V200H0Z" />
        <path className="nm-hill-mid" d="M0 150C120 128 250 140 360 152S600 122 740 132 900 156 1000 144V200H0Z" />
        <path className="nm-hill-front" d="M0 178C160 162 300 172 470 180S780 160 1000 172V200H0Z" />
      </svg>
      <svg className="nm-streamers" viewBox="0 0 1000 120" preserveAspectRatio="none">
        <path className="nm-streamer" data-tone={0} d="M-20 18C60 60 120 0 190 34S300 70 360 26" />
        <path className="nm-streamer" data-tone={2} d="M1020 12C940 54 880 4 810 30S700 66 640 22" />
        <path className="nm-streamer nm-streamer-thin" data-tone={1} d="M-20 40C80 70 150 24 240 52" />
        <path className="nm-streamer nm-streamer-thin" data-tone={3} d="M1020 44C920 72 860 30 770 54" />
      </svg>
      <div className="nm-confetti-field">{DAWN_CONFETTI.map(piece)}</div>
    </>
  )
}

const BACKDROPS: Partial<Record<ColorTheme, () => React.JSX.Element>> = {
  "fibre-pulse": FibreBackdrop,
  airwave: AirwaveBackdrop,
  "packet-flow": PacketBackdrop,
  evergreen: EvergreenBackdrop,
  "fairy-lights": FairyLightsBackdrop,
  "gnome-village": GnomeVillageBackdrop,
  "sleigh-ride": SleighRideBackdrop,
  "midnight-fireworks": MidnightFireworksBackdrop,
  "confetti-dawn": ConfettiDawnBackdrop,
}

/** Renders the moving background when a motion theme is active, otherwise nothing. */
export function MotionThemeBackdrop({ theme, className }: { theme?: ColorTheme; className?: string }) {
  const { colorTheme } = useColorTheme()
  const active = theme ?? colorTheme
  const Backdrop = BACKDROPS[active]
  if (!Backdrop) return null

  return (
    <div className={cn("nm-backdrop", className)} data-nm={active} aria-hidden="true">
      <Backdrop />
    </div>
  )
}
