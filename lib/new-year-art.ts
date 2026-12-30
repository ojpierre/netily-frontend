// Shared, deterministic geometry for the New Year themes (admin Midnight Fireworks and
// Confetti Dawn, captive portal Midnight Countdown and Resolutions). Pure functions with
// fixed seeds, so server and client renders always match (no Math.random at render).

/** Small seeded PRNG (mulberry32): same seed, same sequence, on server and client. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => n.toFixed(1)

export interface Skyline {
  /** Building silhouettes as one path in a 1000 x `height` viewBox, ground at the bottom. */
  d: string
  /** Lit windows; `blink` ones fade in and out slowly. */
  windows: { x: number; y: number; w: number; h: number; blink: boolean; delay: number }[]
  /** Rooftop aerials with a red beacon. */
  beacons: { x: number; y: number; delay: number }[]
}

/**
 * A city skyline: towers of varied height and width, a few with stepped tops or spires,
 * across a 1000-wide viewBox. Taller in the middle third so the bursts above have room
 * at the sides.
 */
export function skyline(height: number, seed: number, density = 1): Skyline {
  const r = rng(seed)
  let d = ""
  const windows: Skyline["windows"] = []
  const beacons: Skyline["beacons"] = []
  let x = -10
  while (x < 1010) {
    const w = (26 + r() * 46) / density
    const centre = 1 - Math.abs((x + w / 2 - 500) / 500) // 1 in the middle, 0 at the edges
    const h = height * (0.22 + r() * 0.38 + centre * 0.3)
    const top = height - h
    const kind = r()
    if (kind < 0.18) {
      // stepped top
      const step = w * 0.22
      d += `M${f(x)} ${height}V${f(top + 10)}H${f(x + step)}V${f(top)}H${f(x + w - step)}V${f(top + 10)}H${f(x + w)}V${height}Z`
    } else if (kind < 0.3) {
      // spire
      const cx = x + w / 2
      d += `M${f(x)} ${height}V${f(top)}H${f(cx - 3)}L${f(cx)} ${f(top - h * 0.18)}L${f(cx + 3)} ${f(top)}H${f(x + w)}V${height}Z`
    } else {
      d += `M${f(x)} ${height}V${f(top)}H${f(x + w)}V${height}Z`
      if (kind > 0.82) beacons.push({ x: x + w * 0.5, y: top - 9, delay: -r() * 3 })
    }
    // a sparse grid of lit windows
    const cols = Math.max(1, Math.floor((w - 8) / 9))
    const rows = Math.max(1, Math.floor((h - 14) / 12))
    for (let c = 0; c < cols; c++) {
      for (let k = 0; k < rows; k++) {
        if (r() > 0.17) continue
        windows.push({
          x: x + 5 + c * 9,
          y: top + 8 + k * 12,
          w: 4,
          h: 5,
          blink: r() < 0.3,
          delay: -r() * 9,
        })
      }
    }
    x += w + (r() < 0.2 ? 4 : 0)
  }
  return { d, windows, beacons }
}

export interface Burst {
  /** Centre, as percentages of the backdrop. */
  x: number
  y: number
  /** Radius in px at full bloom. */
  size: number
  /** Index into the theme's burst colour cycle. */
  tone: number
  /** Cycle length and offset in seconds. */
  dur: number
  delay: number
  /** Ray count. */
  rays: number
}

/** Firework bursts spread over the sky (upper part of the page), staggered so one is always blooming. */
export function bursts(count: number, seed: number): Burst[] {
  const r = rng(seed)
  const out: Burst[] = []
  for (let i = 0; i < count; i++) {
    const lane = (i + 0.5) / count
    out.push({
      x: 8 + lane * 84 + (r() - 0.5) * 10,
      y: 10 + r() * 30,
      size: 46 + r() * 46,
      tone: i % 4,
      dur: 5.5 + r() * 3,
      delay: -((i * 1.7 + r()) % 6),
      rays: 12 + Math.floor(r() * 3) * 2,
    })
  }
  return out
}

/** Rays of one burst as an SVG path around (0,0) in a radius-1 space: short dashes radiating out. */
export function burstRays(rays: number): string {
  let d = ""
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    d += `M${(c * 0.32).toFixed(3)} ${(s * 0.32).toFixed(3)}L${(c * 0.92).toFixed(3)} ${(s * 0.92).toFixed(3)}`
  }
  return d
}

/** Spark tips at the end of each ray, for the glitter that lingers after the bloom. */
export function burstTips(rays: number): { x: number; y: number }[] {
  return Array.from({ length: rays }, (_, i) => {
    const a = (i / rays) * Math.PI * 2 + Math.PI / rays
    return { x: Math.cos(a) * 0.98, y: Math.sin(a) * 0.98 }
  })
}

export interface ConfettiPiece {
  /** Left position in % of the width. */
  x: number
  /** Piece size in px. */
  w: number
  h: number
  /** Index into the theme's confetti colour cycle. */
  tone: number
  /** Shape: a paper strip, a square, or a round dot. */
  shape: "strip" | "square" | "dot"
  /** Fall duration and offset (s), sideways drift (px) and spin turns per fall. */
  dur: number
  delay: number
  drift: number
  spin: number
}

/** Confetti for a falling layer, spread evenly across the width with seeded jitter. */
export function confetti(count: number, seed: number, scale = 1): ConfettiPiece[] {
  const r = rng(seed)
  return Array.from({ length: count }, (_, i) => {
    const kind = r()
    const shape: ConfettiPiece["shape"] = kind < 0.55 ? "strip" : kind < 0.8 ? "square" : "dot"
    const base = (shape === "strip" ? 5 : 6) * scale
    return {
      x: ((i + 0.5) / count) * 100 + (r() - 0.5) * (80 / count),
      w: shape === "strip" ? base * 0.7 : base,
      h: shape === "strip" ? base * 2 : base,
      tone: i % 5,
      shape,
      dur: 9 + r() * 9,
      delay: -r() * 18,
      drift: (r() - 0.5) * 120,
      spin: 1 + Math.floor(r() * 3),
    }
  })
}

