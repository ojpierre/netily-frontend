// Palettes for Netily Wrapped. Every gradient stop is dark enough that white text
// keeps >= 4.5:1 contrast (checked with contrastRatio below; see scripts note in gallery).
import type { WrappedArchetype } from "./types"

export interface Palette {
  name: string
  a: string // gradient start
  b: string // gradient end
  accent: string // bright accent for large decorative shapes / hero highlights
}

export const STORY_PALETTES: Palette[] = [
  { name: "violet-coral", a: "#3b0f8c", b: "#9d174d", accent: "#fcd34d" },
  { name: "teal-lime", a: "#064e4b", b: "#14532d", accent: "#bef264" },
  { name: "midnight-amber", a: "#0b1437", b: "#7c2d12", accent: "#fbbf24" },
  { name: "ocean", a: "#0c2d6b", b: "#155e75", accent: "#67e8f9" },
  { name: "magenta-indigo", a: "#701a75", b: "#1e3a8a", accent: "#f9a8d4" },
  { name: "ember", a: "#7f1d1d", b: "#4a1d6b", accent: "#fdba74" },
]

export const ARCHETYPE_PALETTES: Record<string, Palette> = {
  night_owl: { name: "night-owl", a: "#0b1030", b: "#312e81", accent: "#a5b4fc" },
  hotspot_hustler: { name: "hustler", a: "#7c2d12", b: "#9a3412", accent: "#fde047" },
  fibre_builder: { name: "fibre", a: "#064e3b", b: "#155e75", accent: "#5eead4" },
  community_pillar: { name: "pillar", a: "#831843", b: "#5b21b6", accent: "#fda4af" },
  rocket: { name: "rocket", a: "#1e1b4b", b: "#9f1239", accent: "#fdba74" },
  steady_hand: { name: "steady", a: "#1e3a5f", b: "#115e59", accent: "#fde68a" },
}

export const PLATFORM_PALETTE: Palette = { name: "platform", a: "#0a1330", b: "#0f4c5c", accent: "#5eead4" }

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")

function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

function luminance([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function contrastRatio(fg: string, bg: string): number {
  const f = hexToRgb(fg), b = hexToRgb(bg)
  if (!f || !b) return 1
  const l1 = luminance(f), l2 = luminance(b)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

/** Palette tinted from the ISP's own brand colour; always dark enough for white text. */
export function brandPalette(brand: string | null | undefined): Palette | null {
  const rgb = brand ? hexToRgb(brand) : null
  if (!rgb) return null
  const black: [number, number, number] = [8, 10, 26]
  const navy: [number, number, number] = [30, 27, 75]
  const white: [number, number, number] = [255, 255, 255]
  return {
    name: "brand",
    a: toHex(mix(rgb, black, 0.66)),
    b: toHex(mix(rgb, navy, 0.72)),
    accent: toHex(mix(rgb, white, 0.62)),
  }
}

export function archetypePalette(a: WrappedArchetype | null | undefined): Palette | null {
  return a ? ARCHETYPE_PALETTES[a.id] ?? ARCHETYPE_PALETTES.steady_hand : null
}

export function rotatingPalette(index: number): Palette {
  return STORY_PALETTES[((index % STORY_PALETTES.length) + STORY_PALETTES.length) % STORY_PALETTES.length]
}
