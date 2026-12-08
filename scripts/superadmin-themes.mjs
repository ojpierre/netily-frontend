// Generates app/superadmin/superadmin-themes.css and checks WCAG contrast.
// Usage: node scripts/superadmin-themes.mjs app/superadmin/superadmin-themes.css
import { writeFileSync } from "node:fs"

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
const tw = {
  slate: [[98.4,.003,247.858],[96.8,.007,247.896],[92.9,.013,255.508],[86.9,.022,252.894],[70.4,.04,256.788],[55.4,.046,257.417],[44.6,.043,257.281],[37.2,.044,257.287],[27.9,.041,260.031],[20.8,.042,265.755],[12.9,.042,264.695]],
  zinc: [[98.5,0,0],[96.7,.001,286.375],[92,.004,286.32],[87.1,.006,286.286],[70.5,.015,286.067],[55.2,.016,285.938],[44.2,.017,285.786],[37,.013,285.805],[27.4,.006,286.033],[21,.006,285.885],[14.1,.005,285.823]],
  stone: [[98.5,.001,106.423],[97,.001,106.424],[92.3,.003,48.717],[86.9,.005,56.366],[70.9,.01,56.259],[55.3,.013,58.071],[44.4,.011,73.639],[37.4,.01,67.558],[26.8,.007,34.298],[21.6,.006,56.043],[14.7,.004,49.25]],
  violet: [[96.9,.016,293.756],[94.3,.029,294.588],[89.4,.057,293.283],[81.1,.111,293.571],[70.2,.183,293.541],[60.6,.25,292.717],[54.1,.281,293.009],[49.1,.27,292.581],[43.2,.232,292.759],[38,.189,293.745],[28.3,.141,291.089]],
  blue: [[97,.014,254.604],[93.2,.032,255.585],[88.2,.059,254.128],[80.9,.105,251.813],[70.7,.165,254.624],[62.3,.214,259.815],[54.6,.245,262.881],[48.8,.243,264.376],[42.4,.199,265.638],[37.9,.146,265.522],[28.2,.091,267.935]],
  cyan: [[98.4,.019,200.873],[95.6,.045,203.388],[91.7,.08,205.041],[86.5,.127,207.078],[78.9,.154,211.53],[71.5,.143,215.221],[60.9,.126,221.723],[52,.105,223.128],[45,.085,224.283],[39.8,.07,227.392],[30.2,.056,229.695]],
  orange: [[98,.016,73.684],[95.4,.038,75.164],[90.1,.076,70.697],[83.7,.128,66.29],[75,.183,55.934],[70.5,.213,47.604],[64.6,.222,41.116],[55.3,.195,38.402],[47,.157,37.304],[40.8,.123,38.172],[26.6,.079,36.259]],
}

// Lagoon neutrals: slate lightness, a deep teal-navy hue, a touch more chroma.
const lagoon = tw.slate.map(([l, c], i) => [l, +(c * (i >= 7 ? 1.25 : 1.1)).toFixed(3), 222])

// Accent ramps. Lagoon/Ember shift the solid steps one notch darker so white
// button text on *-600 keeps 4.5:1, while 300/400 stay bright for text on dark.
const shift = (r) => [r[0], r[1], r[2], r[3], r[4], r[6], r[7], r[8], r[9], r[10], [22, r[10][1] * 0.8, r[10][2]]]

const themes = {
  midnight: { neutral: tw.slate, accent: tw.violet },
  graphite: { neutral: tw.zinc, accent: tw.blue },
  lagoon: { neutral: lagoon, accent: shift(tw.cyan) },
  ember: { neutral: tw.stone, accent: shift(tw.orange) },
}

// ── colour maths (OKLCH → sRGB → relative luminance) ──
function oklchToSrgb([L, C, H]) {
  const l = L / 100, h = (H * Math.PI) / 180
  const a = C * Math.cos(h), b = C * Math.sin(h)
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b
  const s_ = l - 0.0894841775 * a - 1.291485548 * b
  const [L3, M3, S3] = [l_ ** 3, m_ ** 3, s_ ** 3]
  const lin = [
    4.0767416621 * L3 - 3.3077115913 * M3 + 0.2309699292 * S3,
    -1.2684380046 * L3 + 2.6097574011 * M3 - 0.3413193965 * S3,
    -0.0041960863 * L3 - 0.7034186147 * M3 + 1.707614701 * S3,
  ]
  return lin.map((v) => Math.min(1, Math.max(0, v)))
}
const lum = (c) => { const [r, g, b] = oklchToSrgb(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05) }
const WHITE = [100, 0, 0]
const at = (ramp, step) => ramp[STEPS.indexOf(step)]

let fail = 0
const checks = []
for (const [name, t] of Object.entries(themes)) {
  const rows = [
    ["white on accent-600 (primary button)", WHITE, at(t.accent, 600), 4.5],
    ["accent-400 on neutral-900 (link/icon text)", at(t.accent, 400), at(t.neutral, 900), 4.5],
    ["accent-300 on neutral-900", at(t.accent, 300), at(t.neutral, 900), 4.5],
    ["accent-400 on neutral-950", at(t.accent, 400), at(t.neutral, 950), 4.5],
    ["neutral-400 on neutral-900 (muted text)", at(t.neutral, 400), at(t.neutral, 900), 4.5],
    ["neutral-400 on neutral-950", at(t.neutral, 400), at(t.neutral, 950), 4.5],
    ["neutral-100 on neutral-900 (body text)", at(t.neutral, 100), at(t.neutral, 900), 7],
  ]
  for (const [label, fg, bg, min] of rows) {
    const r = ratio(fg, bg)
    const ok = r >= min
    if (!ok) fail++
    checks.push(`${ok ? "PASS" : "FAIL"} ${name.padEnd(9)} ${label.padEnd(44)} ${r.toFixed(2)} (min ${min})`)
  }
}
console.log(checks.join("\n"))

// ── CSS ──
const fmt = ([l, c, h]) => `oklch(${+l.toFixed(1)}% ${+(+c).toFixed(3)} ${+(+h).toFixed(3)})`
const ramp = (fam, r) => STEPS.map((s, i) => `  --color-${fam}-${s}: ${fmt(r[i])};`).join("\n")

const tokens = `
  /* shadcn tokens, so dialogs, dropdowns and inputs (portalled outside the shell) match */
  --background: var(--color-slate-950);
  --foreground: var(--color-slate-100);
  --card: var(--color-slate-900);
  --card-foreground: var(--color-slate-100);
  --popover: var(--color-slate-900);
  --popover-foreground: var(--color-slate-100);
  --primary: var(--color-violet-600);
  --primary-foreground: oklch(100% 0 0);
  --secondary: var(--color-slate-800);
  --secondary-foreground: var(--color-slate-100);
  --muted: var(--color-slate-800);
  --muted-foreground: var(--color-slate-400);
  --accent: var(--color-slate-800);
  --accent-foreground: var(--color-slate-50);
  --border: var(--color-slate-800);
  --input: var(--color-slate-700);
  --ring: var(--color-violet-500);
  --chart-1: var(--color-violet-500);
  --chart-2: var(--color-violet-300);
  --chart-3: var(--color-slate-400);
  --chart-4: var(--color-violet-700);
  --chart-5: var(--color-slate-600);
  color-scheme: dark;`

let css = `/*
 * Superadmin themes. GENERATED: edit scripts/superadmin-themes.mjs, not this file.
 *
 * The superadmin pages are written with Tailwind's slate (surfaces, text) and
 * violet (accent) classes. Each theme re-maps those two palettes, plus the
 * shadcn tokens, on <html data-sa-theme="..."> while the superadmin is open, so
 * every page, dialog and dropdown follows the theme without per-page changes.
 * Status colours (emerald, amber, red, sky, blue) are deliberately untouched.
 *
 * ":root:root[...]" outranks the tenant app's [data-theme].dark selectors, and
 * the rules are unlayered, so they beat Tailwind's @layer theme defaults.
 */
`
for (const [name, t] of Object.entries(themes)) {
  css += `\n:root:root[data-sa-theme="${name}"] {\n${ramp("slate", t.neutral)}\n${ramp("violet", t.accent)}\n${tokens}\n}\n`
}
const out = process.argv[2]
if (out) { writeFileSync(out, css); console.log(`\nwrote ${out}`) }
process.exit(fail ? 1 : 0)
