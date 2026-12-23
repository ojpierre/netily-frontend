"use client"

/*
 * Area/line chart for tenant revenue. Colours come from the theme's CSS
 * variables, so the chart follows the active superadmin theme.
 *
 * - stacked: layers are drawn on top of each other (PPPoE + hotspot = total)
 * - split:   index where actual data ends and the projection starts (dashed)
 * - hover or arrow keys move a crosshair with a tooltip showing every series
 * - a visually hidden table gives screen readers the same numbers
 */

import React, { useId, useMemo, useState } from "react"
import { compact, cx } from "./kit"

export type ChartSeries = { key: string; label: string; color: string; values: number[] }

const W = 800
const H = 220
const PAD = 4

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v || 1)))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}

export function RevenueChart({
  labels, series, stacked = false, split, format, caption, height = H,
}: {
  labels: string[]
  series: ChartSeries[]
  stacked?: boolean
  split?: number
  format: (v: number) => string
  caption: string
  height?: number
}) {
  const gid = useId().replace(/:/g, "")
  const [hover, setHover] = useState<number | null>(null)
  const n = labels.length

  // Cumulative tops for stacked charts; plain values otherwise.
  const layers = useMemo(() => {
    let base = new Array(n).fill(0)
    return series.map((s) => {
      const top = s.values.map((v, i) => (stacked ? base[i] : 0) + (Number(v) || 0))
      const layer = { ...s, bottom: stacked ? base : new Array(n).fill(0), top }
      if (stacked) base = top
      return layer
    })
  }, [series, stacked, n])

  const max = niceMax(Math.max(1, ...layers.flatMap((l) => l.top)))
  const x = (i: number) => (n < 2 ? W / 2 : PAD + (i * (W - 2 * PAD)) / (n - 1))
  const y = (v: number) => H - PAD - (v / max) * (H - 2 * PAD)
  const line = (vals: number[], from = 0, to = vals.length - 1) =>
    vals.slice(from, to + 1).map((v, k) => `${k ? "L" : "M"}${x(from + k).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
  const area = (top: number[], bottom: number[], to = top.length - 1) => {
    const up = top.slice(0, to + 1).map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
    const down = bottom.slice(0, to + 1).map((v, i) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse().join(" ")
    return `${up} ${down} Z`
  }
  const cut = split ?? n - 1
  const ticks = [0, 1, 2, 3, 4]
  const every = n > 9 ? 2 : 1

  if (!n) return <p className="py-16 text-center text-sm text-slate-400">No revenue recorded yet.</p>

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const rel = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    setHover(Math.round(rel * (n - 1)))
  }
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setHover((h) => Math.min(n - 1, (h ?? -1) + 1)) }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setHover((h) => Math.max(0, (h ?? n) - 1)) }
    else if (e.key === "Escape") setHover(null)
  }
  const tipLeft = hover === null ? 0 : (x(hover) / W) * 100
  const total = (i: number) => (stacked ? layers[layers.length - 1]?.top[i] ?? 0 : null)

  return (
    <figure className="m-0">
      <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-2">
        <div className="flex flex-col-reverse justify-between pb-6 text-right text-[10px] tabular-nums text-slate-500" style={{ height: height + 24 }} aria-hidden>
          {ticks.map((t) => <span key={t} className="-translate-y-1/2 first:translate-y-0">{compact((max * t) / 4)}</span>)}
        </div>
        <div className="min-w-0">
          <div
            className={cx("relative rounded-md outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60")}
            style={{ height }}
            tabIndex={0}
            role="img"
            aria-label={`${caption}. Use the left and right arrow keys to read each month.`}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
            onKeyDown={onKey}
            onBlur={() => setHover(null)}
          >
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <defs>
                {layers.map((l) => (
                  <linearGradient key={l.key} id={`${gid}-${l.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={l.color} stopOpacity={stacked ? 0.55 : 0.32} />
                    <stop offset="100%" stopColor={l.color} stopOpacity={stacked ? 0.2 : 0} />
                  </linearGradient>
                ))}
              </defs>
              {ticks.map((t) => (
                <line key={t} x1="0" x2={W} y1={y((max * t) / 4)} y2={y((max * t) / 4)}
                  stroke="var(--color-slate-800)" strokeDasharray={t === 0 ? undefined : "3 5"} vectorEffect="non-scaling-stroke" />
              ))}
              {split !== undefined && split < n - 1 && (
                <>
                  <rect x={x(cut)} y="0" width={W - x(cut)} height={H} fill="var(--color-slate-800)" opacity="0.25" />
                  <line x1={x(cut)} x2={x(cut)} y1="0" y2={H} stroke="var(--color-slate-600)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
                </>
              )}
              {layers.map((l) => (
                <path key={`a-${l.key}`} d={area(l.top, l.bottom, cut)} fill={`url(#${gid}-${l.key})`} />
              ))}
              {layers.map((l) => (
                <g key={`l-${l.key}`}>
                  <path d={line(l.top, 0, cut)} fill="none" stroke={l.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  {split !== undefined && cut < n - 1 && (
                    <path d={line(l.top, cut)} fill="none" stroke={l.color} strokeWidth="2" strokeDasharray="6 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  )}
                </g>
              ))}
              {hover !== null && (
                <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="var(--color-slate-500)" vectorEffect="non-scaling-stroke" />
              )}
            </svg>
            {/* Dots are HTML so they stay round on a stretched SVG. */}
            {hover !== null && layers.map((l) => (
              <span
                key={l.key}
                aria-hidden
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-slate-900"
                style={{ left: `${tipLeft}%`, top: `${(y(l.top[hover]) / H) * 100}%`, background: l.color }}
              />
            ))}
            {hover !== null && (
              <div
                role="status"
                className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs shadow-xl shadow-black/40 backdrop-blur"
                style={{ left: `${tipLeft}%`, transform: `translateX(${tipLeft > 60 ? "calc(-100% - 12px)" : "12px"})` }}
              >
                <p className="font-semibold text-white">
                  {labels[hover]}
                  {split !== undefined && hover > cut && <span className="ml-1.5 font-normal text-slate-400">projected</span>}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {[...layers].reverse().map((l) => (
                    <li key={l.key} className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <span className="h-2 w-2 rounded-full" style={{ background: l.color }} aria-hidden />{l.label}
                      </span>
                      <span className="font-medium tabular-nums text-white">{format(Number(l.values[hover]) || 0)}</span>
                    </li>
                  ))}
                  {total(hover) !== null && layers.length > 1 && (
                    <li className="flex justify-between gap-4 border-t border-slate-700/70 pt-1">
                      <span className="text-slate-400">Total</span>
                      <span className="font-semibold tabular-nums text-white">{format(total(hover) ?? 0)}</span>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-500" aria-hidden>
            {labels.map((l, i) => (
              <span key={i} className={cx("tabular-nums", i % every !== 0 && i !== n - 1 && "invisible", hover === i && "font-semibold text-slate-200")}>{l}</span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <thead><tr><th scope="col">Month</th>{layers.map((l) => <th key={l.key} scope="col">{l.label}</th>)}</tr></thead>
        <tbody>
          {labels.map((lab, i) => (
            <tr key={i}>
              <th scope="row">{lab}{split !== undefined && i > cut ? " (projected)" : ""}</th>
              {layers.map((l) => <td key={l.key}>{format(Number(l.values[i]) || 0)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}

export function ChartLegend({ items, note }: { items: { label: string; color: string; dashed?: boolean }[]; note?: React.ReactNode }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {items.map((it) => (
          <li key={it.label} className="flex items-center gap-1.5">
            {it.dashed ? (
              <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: it.color }} aria-hidden />
            ) : (
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} aria-hidden />
            )}
            {it.label}
          </li>
        ))}
      </ul>
      {note && <span className="text-slate-500">{note}</span>}
    </div>
  )
}
