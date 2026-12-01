// Six archetype emblems as plain path data (100x100 viewBox). Rendered as SVG in the
// story and drawn with Path2D in the share image, so both look identical.

export interface EmblemPart {
  d: string
  kind: "fill" | "stroke"
  /** light = white, accent = palette accent, dim = translucent white. */
  tone: "light" | "accent" | "dim"
  width?: number
}

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0 Z`
const star = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r} L${cx + r * 0.28} ${cy - r * 0.28} L${cx + r} ${cy} L${cx + r * 0.28} ${cy + r * 0.28} L${cx} ${cy + r} L${cx - r * 0.28} ${cy + r * 0.28} L${cx - r} ${cy} L${cx - r * 0.28} ${cy - r * 0.28} Z`

export const EMBLEMS: Record<string, EmblemPart[]> = {
  night_owl: [
    { d: "M66 10 A40 40 0 1 0 90 66 A31 31 0 1 1 66 10 Z", kind: "fill", tone: "accent" },
    { d: circle(36, 56, 12), kind: "fill", tone: "light" },
    { d: circle(62, 56, 12), kind: "fill", tone: "light" },
    { d: circle(36, 56, 5), kind: "fill", tone: "dim" },
    { d: circle(62, 56, 5), kind: "fill", tone: "dim" },
    { d: "M45 66 L49 76 L53 66 Z", kind: "fill", tone: "accent" },
    { d: "M24 40 L34 46 M74 40 L64 46", kind: "stroke", tone: "light", width: 4 },
    { d: star(18, 20, 6), kind: "fill", tone: "light" },
    { d: star(44, 12, 4), kind: "fill", tone: "light" },
  ],
  hotspot_hustler: [
    { d: "M12 40 A54 54 0 0 1 88 40", kind: "stroke", tone: "light", width: 7 },
    { d: "M24 52 A37 37 0 0 1 76 52", kind: "stroke", tone: "light", width: 7 },
    { d: "M36 64 A20 20 0 0 1 64 64", kind: "stroke", tone: "light", width: 7 },
    { d: circle(50, 74, 5), kind: "fill", tone: "light" },
    { d: circle(78, 78, 15), kind: "fill", tone: "accent" },
    { d: circle(78, 78, 10), kind: "stroke", tone: "dim", width: 2.5 },
    { d: "M78 72 V84 M74 75 H80 A3 3 0 0 1 80 81 H74", kind: "stroke", tone: "dim", width: 2.5 },
  ],
  fibre_builder: [
    { d: "M6 24 C34 24 36 50 52 50", kind: "stroke", tone: "light", width: 4.5 },
    { d: "M6 50 L52 50", kind: "stroke", tone: "accent", width: 4.5 },
    { d: "M6 76 C34 76 36 50 52 50", kind: "stroke", tone: "light", width: 4.5 },
    { d: "M52 36 H76 Q80 36 80 40 V60 Q80 64 76 64 H52 Z", kind: "fill", tone: "light" },
    { d: "M80 44 H94 V56 H80 Z", kind: "fill", tone: "accent" },
    { d: "M60 42 V58 M67 42 V58", kind: "stroke", tone: "dim", width: 3 },
  ],
  community_pillar: [
    { d: circle(50, 26, 11), kind: "fill", tone: "light" },
    { d: circle(22, 46, 9), kind: "fill", tone: "light" },
    { d: circle(78, 46, 9), kind: "fill", tone: "light" },
    { d: "M30 66 Q50 38 70 66 V74 H30 Z", kind: "fill", tone: "light" },
    { d: "M6 70 Q22 50 34 66", kind: "stroke", tone: "dim", width: 5 },
    { d: "M94 70 Q78 50 66 66", kind: "stroke", tone: "dim", width: 5 },
    { d: "M50 84 C40 76 36 70 42 66 C46 63 50 66 50 70 C50 66 54 63 58 66 C64 70 60 76 50 84 Z", kind: "fill", tone: "accent" },
  ],
  rocket: [
    { d: "M50 6 C68 24 70 54 62 72 L38 72 C30 54 32 24 50 6 Z", kind: "fill", tone: "light" },
    { d: circle(50, 36, 8), kind: "fill", tone: "accent" },
    { d: "M38 54 L20 76 L38 72 Z", kind: "fill", tone: "accent" },
    { d: "M62 54 L80 76 L62 72 Z", kind: "fill", tone: "accent" },
    { d: "M42 76 L50 96 L58 76 Z", kind: "fill", tone: "accent" },
    { d: star(16, 20, 5), kind: "fill", tone: "light" },
    { d: star(86, 30, 4), kind: "fill", tone: "light" },
  ],
  steady_hand: [
    { d: "M50 6 L86 20 V48 C86 72 70 86 50 94 C30 86 14 72 14 48 V20 Z", kind: "fill", tone: "dim" },
    { d: "M50 6 L86 20 V48 C86 72 70 86 50 94 C30 86 14 72 14 48 V20 Z", kind: "stroke", tone: "light", width: 4.5 },
    { d: "M32 50 L45 63 L69 37", kind: "stroke", tone: "accent", width: 8 },
  ],
}

export function emblemFor(id: string): EmblemPart[] {
  return EMBLEMS[id] ?? EMBLEMS.steady_hand
}
