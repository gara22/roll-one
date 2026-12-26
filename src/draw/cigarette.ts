import { type Cigarette, average, DRY, FILTER_END, SLICES } from '../cigarette'
import { clamp, noise, type Point } from '../maths'
import type { Supplies } from '../supplies'
import { Ink } from './ink'

/** Flaws are drawn this much worse than they are. */
const EXAGGERATION = 1.5
const SLICE_LENGTH = 5.7

/** One slice of the drawn cigarette. `angle` is the direction towards the lit end. */
export interface SpinePoint extends Point {
  angle: number
  radius: number
  open: boolean
  soaked: number
}

export interface CigarettePlacement {
  /** Middle of the mouth end, in pixels. */
  at: Point
  /** Pixels per unit; the cigarette is about 285 units long. */
  scale: number
  angle: number
  /** Bend from being waved about, 0 when still. */
  swing?: number
}

/** Follows the cigarette from the mouth end to the lit end, sagging where it was rolled badly. */
export function traceCigarette(cigarette: Cigarette, placement: CigarettePlacement): SpinePoint[] {
  const { tobacco, packing, wetness, filter, cone } = cigarette
  const { scale, swing = 0 } = placement
  const mean = average(tobacco)
  const usual = 7 + Math.sqrt(mean) * 4 + clamp(mean - 4, 0, 8) * 2.4 * EXAGGERATION
  const spine: SpinePoint[] = []
  let { x, y } = placement.at
  let angle = placement.angle
  for (let i = 0; i < SLICES; i++) {
    const u = i / SLICES
    const loose = 1 - clamp(packing[i]!, 0, 1)
    const thin = clamp(1.3 - tobacco[i]!, 0, 1.3)
    const soaked = clamp(wetness[i]! - 1.8, 0, 2.5)
    const full = 5 + Math.sqrt(tobacco[i]!) * 4.6 * (1 + loose * 0.35)
    let radius = clamp(usual + (full - usual) * EXAGGERATION, 2.5, 60)
    radius *= clamp(1 + cone * (u - 0.5) * 1.5 * EXAGGERATION, 0.25, 2.4)
    if (filter) {
      if (filter.at < FILTER_END) {
        // A filter in its place keeps the mouth end in shape.
        if (Math.abs(u - filter.at) < 0.055) radius = Math.max(radius, 10)
      } else radius += 13 * Math.exp(-(((u - filter.at) / 0.05) ** 2))
    }
    angle += (0.001 + loose * 0.012 + thin * 0.022 + soaked * 0.02) * EXAGGERATION * (0.35 + u)
    angle += swing * 0.004 * (1 + thin * 2)
    angle = Math.min(angle, 1.75)
    spine.push({ x, y, angle, radius: radius * scale, open: wetness[i]! < DRY, soaked })
    x += Math.cos(angle) * SLICE_LENGTH * scale
    y += Math.sin(angle) * SLICE_LENGTH * scale
  }
  return spine
}

/** A point beside the spine: -1 is the upper edge, 1 the lower one. */
const beside = (slice: SpinePoint, across: number): Point => ({
  x: slice.x - Math.sin(slice.angle) * across * slice.radius,
  y: slice.y + Math.cos(slice.angle) * across * slice.radius,
})

const SEAM = -0.35

/** Draws a finished cigarette with all its flaws. `time` in seconds moves drips and crumbs. */
export function drawCigarette(ink: Ink, cigarette: Cigarette, placement: CigarettePlacement, supplies: Supplies, time: number) {
  const { scale } = placement
  const { filter } = cigarette
  const { strand: brown, dark } = supplies.tobacco
  const spine = traceCigarette(cigarette, placement)
  const mouth = spine[0]!
  const lit = spine[SLICES - 1]!
  const strand = (at: Point, angle: number, length: number) =>
    ink.strand(at.x, at.y, angle, length * scale, brown, 2.4 * scale)

  // Tobacco sticking out of the lit end, more of it when packed too hard.
  const squeezed = clamp(average(cigarette.packing) - 1.5, 0, 2)
  if (average(cigarette.tobacco) > 0.2)
    for (let i = 0; i < 10 + squeezed * 14; i++) {
      const across = noise(i) * 2 - 1
      const from = beside(lit, across * 0.8)
      const out = (3 + squeezed * 8 * noise(i + 20)) * scale
      strand({ x: from.x + Math.cos(lit.angle) * out, y: from.y + Math.sin(lit.angle) * out }, lit.angle + across * 0.7, 13 + squeezed * 8)
    }
  // Without a filter it falls out of the mouth end.
  if (!filter)
    for (let i = 0; i < 18; i++) {
      const from = beside(mouth, noise(i) * 1.6 - 0.8)
      const fall = i % 2 ? (time * 50 * (0.4 + noise(i + 9)) + noise(i + 50) * 90) % 90 : 0
      strand({ x: from.x - noise(i + 30) * 14 * scale, y: from.y + fall * scale }, noise(i + 60) * 3, 11)
    }
  if (filter && filter.at < FILTER_END) {
    const crooked = Math.sin(filter.angle) * 1.1
    ink.inside({ x: mouth.x - Math.cos(mouth.angle) * 4 * scale, y: mouth.y - Math.sin(mouth.angle) * 4 * scale }, mouth.angle + crooked, () =>
      drawFilterShape(ink, supplies, scale, Math.max(8, (mouth.radius / scale) * 0.88)),
    )
  }

  // The paper, with an outline that follows every lump.
  const upper = spine.map((slice, i) => ink.wobble(beside(slice, -1), i, 0.4))
  const lower = spine.map((slice, i) => ink.wobble(beside(slice, 1), i + 100, 0.4))
  const outline = [...upper, ...lower.reverse()]
  ink.polygon(outline, '#fffdf6', 3.8)
  ink.ctx.save()
  ink.ctx.beginPath()
  for (const point of outline) ink.ctx.lineTo(point.x, point.y)
  ink.ctx.clip()
  // Pencil hatching bends around the lumps.
  for (let i = 1; i < SLICES; i++) {
    const top = beside(spine[i]!, 0.1 + noise(i) * 0.3)
    ink.line([top, beside(spine[Math.max(0, i - 1)]!, 0.95)], 1.5 * scale, '#cdb999')
  }
  spine.forEach((slice) => {
    if (slice.soaked < 0.1) return
    ink.ctx.globalAlpha = clamp(slice.soaked, 0.3, 0.6)
    ink.line([beside(slice, -0.9), beside(slice, 0.95)], 7 * scale, '#9fc6d6')
    ink.ctx.globalAlpha = 1
  })
  if (filter && filter.at >= FILTER_END) {
    // Swallowed: it shows through the paper.
    const slice = spine[clamp(Math.round(filter.at * SLICES), 0, SLICES - 1)]!
    ink.ctx.globalAlpha = 0.45
    ink.inside(slice, slice.angle + Math.sin(filter.angle) * 1.2, () => drawFilterShape(ink, supplies, scale, 9))
    ink.ctx.globalAlpha = 1
  }
  ink.ctx.restore()

  for (let i = 1; i < SLICES - 1; i++)
    if (!spine[i]!.open) ink.line([beside(spine[i]!, SEAM), beside(spine[i + 1]!, SEAM)], 1.8 * scale, '#b9a384')
  for (let i = 3; i < SLICES; i += 6) {
    const slice = spine[i]!
    if (slice.soaked < 0.15) continue
    const from = beside(slice, 1)
    const fall = ((time * 40 + noise(i) * 60) % 70) * scale
    ink.shape(() => ink.ctx.ellipse(from.x, from.y + fall, 3.5 * scale, 5 * scale, 0, 0, 7), '#7cc0ea', 2)
  }

  for (const [from, to] of openStretches(spine)) drawBurst(ink, cigarette, spine, from, to, scale, supplies)

  cigarette.rips.forEach((rip, index) => {
    const slice = spine[clamp(Math.floor(rip.at * SLICES), 1, SLICES - 2)]!
    const at = beside(slice, index % 2 ? 0.25 : -0.1)
    const size = (5 + rip.depth * 9) * Math.sqrt(EXAGGERATION) * scale
    ink.inside(at, slice.angle, () => {
      const corners = [[-1, 0], [-0.3, -0.7], [0.2, -0.4], [1, 0], [0.3, 0.7], [-0.2, 0.4]] as const
      ink.polygon(corners.map(([x, y]) => ({ x: x * size, y: y * size })), dark, 2.4)
    })
    strand({ x: at.x, y: at.y - 4 * scale }, 1, 14)
    strand({ x: at.x + 3 * scale, y: at.y + 3 * scale }, 2.4, 11)
  })
}

/** Runs of slices whose seam did not stick. */
function openStretches(spine: SpinePoint[]): [number, number][] {
  const runs: [number, number][] = []
  let start = -1
  for (let i = 0; i <= spine.length; i++) {
    if (spine[i]?.open) {
      if (start < 0) start = i
    } else if (start >= 0) {
      if (i - start > 1) runs.push([start, i])
      start = -1
    }
  }
  return runs
}

/** The seam gapes: tobacco in the hole, and a flap of paper standing up behind it. */
function drawBurst(ink: Ink, cigarette: Cigarette, spine: SpinePoint[], from: number, to: number, scale: number, supplies: Supplies) {
  const run = spine.slice(from, to)
  const gape = (i: number) => 0.55 * Math.sin(((i + 0.5) / run.length) * Math.PI)
  const behind = run.map((slice, i) => beside(slice, SEAM - gape(i)))
  const front = run.map((slice, i) => beside(slice, SEAM + gape(i)))
  const first = beside(run[0]!, SEAM - 0.05)
  const last = beside(run[run.length - 1]!, SEAM - 0.05)
  const peak = beside(run[run.length >> 1]!, -1.5 - EXAGGERATION * 0.5)
  ink.shape(
    () => {
      ink.ctx.moveTo(first.x, first.y)
      ink.ctx.quadraticCurveTo(peak.x, peak.y, last.x, last.y)
      for (const point of [...behind].reverse()) ink.ctx.lineTo(point.x, point.y)
      ink.ctx.closePath()
    },
    supplies.paper.sheet,
    2.6,
  )
  ink.polygon([...behind, ...front.reverse()], supplies.tobacco.dark, 2.6)
  run.forEach((slice, i) => {
    if (cigarette.tobacco[from + i]! < 0.3) return
    for (let j = 0; j < 3; j++) {
      const at = beside(slice, SEAM + 1.2 * gape(i) * (noise(i * 3 + j) * 2 - 1))
      ink.strand(at.x, at.y, slice.angle + noise(i * 5 + j) * 3, 12 * scale, supplies.tobacco.strand, 2.4 * scale)
    }
  })
}

/** A filter lying along the x axis around the origin. */
export function drawFilterShape(ink: Ink, supplies: Supplies, scale: number, radius = 8) {
  const { ctx } = ink
  ink.shape(() => ctx.roundRect(-16 * scale, -radius * scale, 32 * scale, radius * 2 * scale, 4 * scale), supplies.filter.body, 2.8)
  ctx.fillStyle = supplies.filter.tip
  ctx.fillRect(-12 * scale, (2 - radius) * scale, 3 * scale, (radius * 2 - 4) * scale)
}
