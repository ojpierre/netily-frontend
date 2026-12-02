// Share-image rendering for Netily Wrapped using the native Canvas 2D API (no dependencies).
import { emblemFor } from "./emblems"
import type { Palette } from "./palettes"

export type ShareFormat = "story" | "feed"

export interface PosterHighlight { label: string; value: string }

export interface PosterInput {
  format: ShareFormat
  year: number
  name: string
  logoUrl?: string | null
  archetype: { id: string; title: string; line: string } | null
  palette: Palette
  highlights: PosterHighlight[]
  /** Shown instead of the archetype block when there is none (welcome edition, platform). */
  tagline?: string
}

export const POSTER_SIZES: Record<ShareFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  feed: { w: 1080, h: 1350 },
}

export const FOOTER_SITE = "netily.co.ke"
/** Accessible/fallback text for the footer; the poster itself draws the official lockup. */
export const FOOTER_TEXT = `Powered by Internetily · ${FOOTER_SITE}`
/** Official white lockup (public/brand). Same origin, so it never taints the canvas. */
const BRAND_LOCKUP_URL = "/brand/internetily-lockup-white.png"

function cssFont(variable: string, fallback: string): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
    return v ? `${v}, ${fallback}` : fallback
  } catch {
    return fallback
  }
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
    window.setTimeout(() => resolve(null), 6000)
  })
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ""
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else line = test
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, "") + "…"
    return kept
  }
  return lines
}

function drawEmblem(ctx: CanvasRenderingContext2D, id: string, palette: Palette, x: number, y: number, size: number) {
  const scale = size / 100
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  for (const part of emblemFor(id)) {
    const color = part.tone === "light" ? "#ffffff" : part.tone === "accent" ? palette.accent : "rgba(255,255,255,0.4)"
    const path = new Path2D(part.d)
    if (part.kind === "fill") { ctx.fillStyle = color; ctx.fill(path) }
    else { ctx.strokeStyle = color; ctx.lineWidth = part.width ?? 4; ctx.stroke(path) }
  }
  ctx.restore()
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number) {
  let a = 1234567
  const rand = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 }
  ctx.save()
  ctx.globalAlpha = 0.05
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = rand() > 0.5 ? "#fff" : "#000"
    ctx.fillRect(rand() * w, rand() * h, 2, 2)
  }
  ctx.restore()
}

export async function renderPoster(input: PosterInput): Promise<Blob> {
  const { w, h } = POSTER_SIZES[input.format]
  const story = input.format === "story"
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas is not supported in this browser.")

  const display = cssFont("--font-archivo", '"Arial Black", system-ui, sans-serif')
  const body = cssFont("--font-space-grotesk", "system-ui, sans-serif")
  try {
    await Promise.all([document.fonts.load(`900 80px ${display}`), document.fonts.load(`700 40px ${body}`)])
  } catch { /* fonts are best-effort */ }

  const [logo, brand] = await Promise.all([input.logoUrl ? loadImage(input.logoUrl) : Promise.resolve(null), loadImage(BRAND_LOCKUP_URL)])
  const p = input.palette

  // Background
  const g = ctx.createLinearGradient(0, 0, w * 0.45, h)
  g.addColorStop(0, p.a)
  g.addColorStop(1, p.b)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  for (const [cx, cy, r] of [[w * 0.1, h * 0.06, w * 0.7], [w * 0.95, h * 0.9, w * 0.8]] as const) {
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
    rg.addColorStop(0, `${p.accent}38`)
    rg.addColorStop(1, `${p.accent}00`)
    ctx.fillStyle = rg
    ctx.fillRect(0, 0, w, h)
  }
  grain(ctx, w, h)

  ctx.textBaseline = "alphabetic"
  const pad = 80
  const cx = w / 2

  // Header
  ctx.textAlign = "center"
  ctx.fillStyle = "rgba(255,255,255,0.92)"
  ctx.font = `700 34px ${body}`
  ;(ctx as unknown as { letterSpacing: string }).letterSpacing = "8px"
  ctx.fillText(`NETILY WRAPPED ${input.year}`, cx, story ? 150 : 112)
  ;(ctx as unknown as { letterSpacing: string }).letterSpacing = "0px"

  // Logo
  const logoR = story ? 118 : 64
  const logoY = story ? 330 : 196
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, logoY, logoR, 0, Math.PI * 2)
  ctx.fillStyle = "#fff"
  ctx.shadowColor = "rgba(0,0,0,0.35)"
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 12
  ctx.fill()
  ctx.restore()
  if (logo) {
    const box = logoR * 1.45
    const s = Math.min(box / logo.width, box / logo.height)
    ctx.drawImage(logo, cx - (logo.width * s) / 2, logoY - (logo.height * s) / 2, logo.width * s, logo.height * s)
  } else {
    const ini = input.name.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "N"
    ctx.fillStyle = "#1e1b4b"
    ctx.font = `900 ${logoR * 0.85}px ${display}`
    ctx.textBaseline = "middle"
    ctx.fillText(ini, cx, logoY + 4)
    ctx.textBaseline = "alphabetic"
  }

  // Name
  let y = logoY + logoR + (story ? 100 : 66)
  ctx.fillStyle = "#fff"
  ctx.font = `900 ${story ? 70 : 58}px ${display}`
  const nameLines = wrapLines(ctx, input.name, w - pad * 2, 2)
  for (const line of nameLines) { ctx.fillText(line, cx, y); y += story ? 76 : 64 }
  ctx.font = `600 ${story ? 36 : 32}px ${body}`
  ctx.fillStyle = "rgba(255,255,255,0.92)"
  ctx.fillText(`${input.year}, in numbers`, cx, y + 8)
  y += story ? 70 : 46

  // 2x2 highlight grid
  const gap = 28
  const cellW = (w - pad * 2 - gap) / 2
  const cellH = story ? 290 : 210
  const hl = input.highlights.slice(0, 4)
  hl.forEach((item, i) => {
    const col = i % 2, row = Math.floor(i / 2)
    const x = pad + col * (cellW + gap)
    const cy = y + row * (cellH + gap)
    ctx.fillStyle = "rgba(0,0,0,0.30)"
    rr(ctx, x, cy, cellW, cellH, 36); ctx.fill()
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2; ctx.stroke()
    ctx.textAlign = "left"
    ctx.fillStyle = p.accent
    let size = story ? 96 : 76
    ctx.font = `900 ${size}px ${display}`
    while (ctx.measureText(item.value).width > cellW - 64 && size > 40) { size -= 4; ctx.font = `900 ${size}px ${display}` }
    ctx.fillText(item.value, x + 32, cy + cellH * 0.56)
    ctx.fillStyle = "#fff"
    ctx.font = `700 ${story ? 34 : 30}px ${body}`
    const labelLines = wrapLines(ctx, item.label, cellW - 64, 2)
    labelLines.forEach((l, li) => ctx.fillText(l, x + 32, cy + cellH * 0.56 + 56 + li * 38))
  })
  const rows = Math.ceil(hl.length / 2)
  y += rows * cellH + Math.max(0, rows - 1) * gap + (story ? 70 : 44)

  // Archetype (or tagline)
  ctx.textAlign = "center"
  if (input.archetype) {
    const em = story ? 190 : 96
    drawEmblem(ctx, input.archetype.id, p, cx - em / 2, y, em)
    y += em + (story ? 70 : 50)
    ctx.fillStyle = "#fff"
    ctx.font = `900 ${story ? 62 : 52}px ${display}`
    ctx.fillText(input.archetype.title, cx, y)
    y += story ? 56 : 46
    ctx.fillStyle = "rgba(255,255,255,0.94)"
    ctx.font = `500 ${story ? 36 : 31}px ${body}`
    for (const l of wrapLines(ctx, input.archetype.line, w - pad * 2 - 40, 2)) {
      if (y > h - (story ? 180 : 132)) break // keep clear of the footer lockup
      ctx.fillText(l, cx, y); y += story ? 48 : 42
    }
  } else if (input.tagline) {
    ctx.fillStyle = "#fff"
    ctx.font = `700 ${story ? 44 : 38}px ${body}`
    for (const l of wrapLines(ctx, input.tagline, w - pad * 2 - 40, 3)) { ctx.fillText(l, cx, y + 20); y += story ? 58 : 50 }
  }

  // Footer: official Internetily lockup | site. Drawn at the artwork's own
  // aspect ratio (never stretched); falls back to text if the asset fails.
  const footerMid = h - (story ? 108 : 76)
  ctx.font = `600 32px ${body}`
  ctx.fillStyle = "rgba(255,255,255,0.9)"
  ctx.textBaseline = "middle"
  if (brand) {
    const lh = story ? 60 : 50
    const lw = (brand.width / brand.height) * lh
    const gapX = 30
    const siteW = ctx.measureText(FOOTER_SITE).width
    const total = lw + gapX * 2 + 2 + siteW
    let x = cx - total / 2
    ctx.drawImage(brand, x, footerMid - lh / 2, lw, lh)
    x += lw + gapX
    ctx.fillStyle = "rgba(255,255,255,0.5)"
    ctx.fillRect(x, footerMid - 22, 2, 44)
    x += 2 + gapX
    ctx.fillStyle = "rgba(255,255,255,0.9)"
    ctx.textAlign = "left"
    ctx.fillText(FOOTER_SITE, x, footerMid + 2)
  } else {
    ctx.textAlign = "center"
    ctx.fillText(FOOTER_TEXT, cx, footerMid)
  }
  ctx.textBaseline = "alphabetic"

  return await new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the image."))), "image/png")
    } catch (e) {
      // A cross-origin logo can taint the canvas; retry without it.
      if (input.logoUrl) renderPoster({ ...input, logoUrl: null }).then(resolve, reject)
      else reject(e)
    }
  })
}

export function posterFilename(name: string, year: number, format: ShareFormat): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "netily"
  return `netily-wrapped-${year}-${slug}-${format}.png`
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Native share with the PNG attached when supported, otherwise a download. */
export async function sharePoster(blob: Blob, filename: string, text: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], filename, { type: "image/png" })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text, title: "Netily Wrapped" })
      return "shared"
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return "cancelled"
    }
  }
  downloadBlob(blob, filename)
  return "downloaded"
}
