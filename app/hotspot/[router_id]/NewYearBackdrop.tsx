// Backdrops for the New Year captive portal themes:
//  - "fireworks" (25 Midnight Countdown): stars, fireworks blooming over a city skyline
//  - "confetti"  (26 Resolutions): a soft sunrise glow, paper streamers and tumbling confetti
// Built for cheap phones like SnowBackdrop: SVG and plain elements moved with transform /
// opacity keyframes only (no canvas, no JS loop, no filter). Geometry is seeded, so the
// server and client renders match. Under prefers-reduced-motion everything stays still.

import type { CSSProperties } from "react"
import { burstRays, burstTips, bursts, confetti, skyline } from "@/lib/new-year-art"

type Vars = CSSProperties & Record<`--${string}`, string | number>

const NY_CSS = `
.cp-ny-root{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.cp-ny-stars{position:absolute;inset:0 0 40% 0;opacity:.8;background-image:
  radial-gradient(1.2px 1.2px at 8% 20%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 22% 8%,#fff 50%,transparent 51%),
  radial-gradient(1.4px 1.4px at 35% 28%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 52% 12%,#fff 50%,transparent 51%),
  radial-gradient(1.2px 1.2px at 64% 32%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 77% 6%,#fff 50%,transparent 51%),
  radial-gradient(1.4px 1.4px at 88% 24%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 45% 44%,#fff 50%,transparent 51%)}
.cp-ny-burst{position:absolute;width:var(--s);height:var(--s);translate:-50% -50%;color:var(--c)}
.cp-ny-burst svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;opacity:0}
.cp-ny-rays{fill:none;stroke:currentColor;stroke-width:.05;stroke-linecap:round}
.cp-ny-glow{fill:none;stroke:currentColor;stroke-width:.16;stroke-linecap:round;opacity:.22}
.cp-ny-tips circle{fill:currentColor}
.cp-ny-trail{position:absolute;left:50%;top:50%;width:2px;height:24vh;margin-left:-1px;border-radius:2px;background:linear-gradient(currentColor,transparent);transform-origin:50% 0;opacity:0}
.cp-ny-skyline{position:absolute;left:0;right:0;bottom:0;width:100%;height:20vh;min-height:110px}
.cp-ny-win{fill:#f6d98b;opacity:.75}
.cp-ny-sun{position:absolute;left:50%;top:-30vmax;width:90vmax;height:90vmax;translate:-50% 0;border-radius:50%;
  background:radial-gradient(circle,rgba(255,214,150,.75) 0 14%,rgba(255,180,140,.32) 30%,transparent 62%)}
.cp-ny-streamers{position:absolute;left:0;right:0;top:0;width:100%;height:110px}
.cp-ny-streamer{fill:none;stroke-width:4;stroke-linecap:round;opacity:.7}
.cp-ny-piece{position:absolute;top:-4%;border-radius:1px;background:var(--c);opacity:.8;will-change:transform}
.cp-ny-piece[data-shape="dot"]{border-radius:50%}
@keyframes cp-ny-trail{0%{opacity:0;transform:translateY(22vh) scaleY(.3)}3%{opacity:.85}13%{opacity:.7;transform:translateY(0) scaleY(1)}17%,100%{opacity:0;transform:translateY(0) scaleY(.1)}}
@keyframes cp-ny-bloom{0%,14%{opacity:0;transform:scale(.08)}17%{opacity:1}42%{opacity:.95;transform:scale(1)}60%,100%{opacity:0;transform:scale(1.06)}}
@keyframes cp-ny-glitter{0%,36%{opacity:0;transform:translateY(0)}44%{opacity:1}50%{opacity:.35}56%{opacity:.9}76%,100%{opacity:0;transform:translateY(7%)}}
@keyframes cp-ny-twinkle{from{opacity:.45}to{opacity:.9}}
@keyframes cp-ny-blink{0%,100%{opacity:.8}50%{opacity:.15}}
@keyframes cp-ny-fall{from{transform:translate3d(0,0,0) rotate3d(1,.35,.2,0turn)}to{transform:translate3d(var(--dx),110vh,0) rotate3d(1,.35,.2,calc(var(--spin) * 1turn))}}
@keyframes cp-ny-sway{from{transform:translateY(-2px) skewX(-3deg)}to{transform:translateY(5px) skewX(3deg)}}
@media (prefers-reduced-motion:no-preference){
.cp-ny-stars{animation:cp-ny-twinkle 6s ease-in-out infinite alternate}
.cp-ny-trail{animation:cp-ny-trail var(--d) ease-out var(--o) infinite}
.cp-ny-bloom{animation:cp-ny-bloom var(--d) cubic-bezier(.15,.7,.3,1) var(--o) infinite}
.cp-ny-tips{animation:cp-ny-glitter var(--d) ease-out var(--o) infinite}
.cp-ny-win-blink{animation:cp-ny-blink 8s ease-in-out var(--o) infinite}
.cp-ny-piece{animation:cp-ny-fall var(--d) linear var(--o) infinite}
.cp-ny-streamer{transform-box:fill-box;transform-origin:50% 0;animation:cp-ny-sway 7s ease-in-out infinite alternate}
}
@media (prefers-reduced-motion:reduce){
.cp-ny-burst:nth-child(even) .cp-ny-bloom{opacity:.6}
.cp-ny-piece{top:var(--still);transform:rotate(28deg)}
}
`

// Fireworks: gold, rose, teal and champagne, timed so one is always opening
const BURST_TONES = ["#f6d98b", "#ff6f9f", "#5fe0d0", "#fff4d6"]
const NY_BURSTS = bursts(5, 2027).map((b) => ({ ...b, d: burstRays(b.rays), tips: burstTips(b.rays) }))
const NY_SKY = skyline(170, 31, 1.1)
const NY_SKY_BACK = skyline(140, 7, 1.35)

// Confetti: coral, gold, teal, plum and sky
const PIECE_TONES = ["#e8603c", "#f2b33d", "#1f9e95", "#9b3c78", "#5b8bd9"]
const NY_CONFETTI = confetti(22, 11)

// Small bursts for the corners of the portal header (25 Midnight Countdown). On phones the
// plan card covers most of the page backdrop, so the header carries its own fireworks.
const HEADER_BURSTS = [
  { left: "10%", top: "30%", size: 64, tone: 0, delay: -0.4 },
  { left: "88%", top: "24%", size: 52, tone: 1, delay: -2.6 },
  { left: "82%", top: "78%", size: 40, tone: 2, delay: -4.2 },
  { left: "16%", top: "80%", size: 36, tone: 3, delay: -5.6 },
].map((b, i) => ({ ...b, d: burstRays(12 + (i % 2) * 2), tips: burstTips(12 + (i % 2) * 2) }))

export function HeaderFireworks() {
  return (
    <div className="pointer-events-none absolute inset-0 opacity-70" aria-hidden="true">
      <style>{NY_CSS}</style>
      {HEADER_BURSTS.map((b, i) => (
        <div
          key={i}
          className="cp-ny-burst"
          style={{ left: b.left, top: b.top, "--s": `${b.size}px`, "--c": BURST_TONES[b.tone], "--d": "6.4s", "--o": `${b.delay}s` } as Vars}
        >
          <svg className="cp-ny-bloom" viewBox="-1 -1 2 2">
            <path className="cp-ny-glow" d={b.d} />
            <path className="cp-ny-rays" d={b.d} />
          </svg>
          <svg className="cp-ny-tips" viewBox="-1 -1 2 2">
            {b.tips.map((t, k) => (
              <circle key={k} cx={t.x.toFixed(3)} cy={t.y.toFixed(3)} r={0.035} />
            ))}
          </svg>
        </div>
      ))}
    </div>
  )
}

export default function NewYearBackdrop({ scene }: { scene: "fireworks" | "confetti" }) {
  return (
    <div className="cp-ny-root" aria-hidden="true">
      <style>{NY_CSS}</style>
      {scene === "fireworks" ? (
        <>
          <div className="cp-ny-stars" />
          {NY_BURSTS.map((b, i) => (
            <div
              key={i}
              className="cp-ny-burst"
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                "--s": `${Math.round(b.size * 1.7)}px`,
                "--c": BURST_TONES[b.tone],
                "--d": `${b.dur}s`,
                "--o": `${b.delay}s`,
              } as Vars}
            >
              <span className="cp-ny-trail" />
              <svg className="cp-ny-bloom" viewBox="-1 -1 2 2">
                <path className="cp-ny-glow" d={b.d} />
                <path className="cp-ny-rays" d={b.d} />
              </svg>
              <svg className="cp-ny-tips" viewBox="-1 -1 2 2">
                {b.tips.map((t, k) => (
                  <circle key={k} cx={t.x.toFixed(3)} cy={t.y.toFixed(3)} r={0.035} />
                ))}
              </svg>
            </div>
          ))}
          <svg className="cp-ny-skyline" viewBox="0 0 1000 170" preserveAspectRatio="xMidYMax slice">
            <path d={NY_SKY_BACK.d} transform="translate(0 30)" fill="#17195a" opacity={0.9} />
            <path d={NY_SKY.d} fill="#0a0b2e" />
            {NY_SKY.windows.map((w, i) => (
              <rect
                key={i}
                className={w.blink ? "cp-ny-win cp-ny-win-blink" : "cp-ny-win"}
                x={w.x}
                y={w.y}
                width={w.w}
                height={w.h}
                rx={0.8}
                style={{ "--o": `${w.delay}s` } as Vars}
              />
            ))}
          </svg>
        </>
      ) : (
        <>
          <div className="cp-ny-sun" />
          <svg className="cp-ny-streamers" viewBox="0 0 400 110" preserveAspectRatio="none">
            <path className="cp-ny-streamer" stroke={PIECE_TONES[0]} d="M-10 14C30 52 66 0 104 28S160 62 196 20" />
            <path className="cp-ny-streamer" stroke={PIECE_TONES[2]} d="M410 10C368 48 334 2 296 26S240 58 204 18" />
            <path className="cp-ny-streamer" stroke={PIECE_TONES[1]} strokeWidth={2.5} d="M-10 36C40 64 80 22 128 48" />
            <path className="cp-ny-streamer" stroke={PIECE_TONES[3]} strokeWidth={2.5} d="M410 40C360 66 322 26 274 50" />
          </svg>
          {NY_CONFETTI.map((p, i) => (
            <span
              key={i}
              className="cp-ny-piece"
              data-shape={p.shape}
              style={{
                left: `${p.x}%`,
                width: `${p.w}px`,
                height: `${p.h}px`,
                "--c": PIECE_TONES[p.tone],
                "--d": `${p.dur}s`,
                "--o": `${p.delay}s`,
                "--dx": `${p.drift}px`,
                "--spin": p.spin,
                "--still": `${Math.round((-p.delay / 18) * 80) + 4}%`,
              } as Vars}
            />
          ))}
        </>
      )}
    </div>
  )
}
