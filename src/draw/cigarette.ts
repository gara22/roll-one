import { type Cigarette, average, DRY, FILTER_END, SLICES } from '../cigarette'
import { clamp, mix, noise, type Point } from '../maths'
import { FILTER, PAPER } from '../rolling/layout'
import type { Filter, Supplies, Tobacco } from '../supplies'
import { type Ink } from './ink'
import { beside, drawPaperMarks, drawRolledPicture, type Slice } from './paper'

/** Flaws are drawn this much worse than they are. */
const EXAGGERATION = 1.5
const SLICE_LENGTH = 4.4
/** How long the paper of a finished cigarette is, in units. */
export const LENGTH = SLICE_LENGTH * SLICES
/** How far a crooked filter sticks out of it, and how far it reaches in. One that is put in well is level with the end. */
export const FILTER_OUT = 28
const FILTER_IN = 12
/** How many slices a filter takes up. */
const FILTER_SLICES = Math.round((FILTER.length / PAPER.width) * SLICES)
/** Unevenness and a cone that nobody would see on a well rolled one, so it comes out as straight as from a packet. */
const HARDLY_UNEVEN = 1.6
const HARDLY_CONE = 0.08

/** What is left of a flaw after taking away what is too small to see. */
const beyond = (value: number, unseen: number) => Math.sign(value) * Math.max(0, Math.abs(value) - unseen)

/** One slice of the drawn cigarette. */
export interface SpinePoint extends Slice {
  open: boolean
  soaked: number
}

export interface CigarettePlacement {
  /** Middle of the mouth end, in pixels. */
  at: Point
  /** Pixels per unit; it is `LENGTH` units long. */
  scale: number
  angle: number
  /** Bend from being waved about, 0 when still. */
  swing?: number
  /** Pixels per unit along its length, when it points away from the eye. */
  stretch?: number
  /** How many times fatter it looks at the mouth end and at the lit end, for the same reason. */
  taper?: [mouth: number, lit: number]
  /** How far and which way it sags: 1 is clockwise and as much as when held flat, -1 the other way. */
  sag?: number
}

/** What smoking has done to a cigarette. */
export interface Burning {
  /** Slices left, from the mouth end. */
  left: number
  /** Slices of ash behind them. */
  ash: number
  /** From 0 to 1. */
  glow: number
  /** Whether it burns at all. */
  lit: boolean
}

/** Follows the cigarette from the mouth end to the lit end, sagging where it was rolled badly. */
export function traceCigarette(cigarette: Cigarette, placement: CigarettePlacement): SpinePoint[] {
  const { tobacco, packing, wetness, filter, cone } = cigarette
  const { scale, swing = 0, stretch = scale, taper = [1, 1], sag = 1 } = placement
  const mean = average(tobacco)
  const usual = 7 + Math.sqrt(mean) * 4
  // Too much tobacco fattens all of it.
  const fat = clamp(mean - 4, 0, 8) * 2.4 * EXAGGERATION
  const spine: SpinePoint[] = []
  let { x, y } = placement.at
  let angle = placement.angle
  for (let i = 0; i < SLICES; i++) {
    const u = i / SLICES
    const loose = 1 - clamp(packing[i]!, 0, 1)
    const thin = clamp(1.3 - tobacco[i]!, 0, 1.3)
    const soaked = clamp(wetness[i]! - 1.8, 0, 2.5)
    const full = 5 + Math.sqrt(tobacco[i]!) * 4.6 * (1 + loose * 0.35)
    let radius = clamp(usual + beyond(full - usual, HARDLY_UNEVEN) * EXAGGERATION + fat, 2.5, 60)
    radius *= clamp(1 + beyond(cone, HARDLY_CONE) * (u - 0.5) * 1.5 * EXAGGERATION, 0.25, 2.4)
    if (filter) {
      if (filter.at < FILTER_END) {
        // A filter in its place keeps the mouth end in shape.
        if (u < FILTER_END) radius = Math.max(radius, 10, 0.92 * usual)
      } else radius += 13 * Math.exp(-(((u - filter.at) / 0.05) ** 2))
    }
    angle += (0.001 + loose * 0.012 + thin * 0.022 + soaked * 0.02) * EXAGGERATION * (0.35 + u) * sag
    angle += swing * 0.004 * (1 + thin * 2)
    angle = clamp(angle, -Math.PI - 1.75, 1.75)
    spine.push({ x, y, angle, radius: radius * scale * mix(taper[0], taper[1], u), open: wetness[i]! < DRY, soaked })
    x += Math.cos(angle) * SLICE_LENGTH * stretch
    y += Math.sin(angle) * SLICE_LENGTH * stretch
  }
  return spine
}

const SEAM = -0.35

/** The point `at` slices from the mouth end, which may lie between two slices. */
export function alongSpine(spine: SpinePoint[], at: number): SpinePoint {
  const i = clamp(Math.floor(at), 0, spine.length - 1)
  const from = spine[i]!
  const to = spine[Math.min(i + 1, spine.length - 1)]!
  const t = clamp(at - i, 0, 1)
  return { ...from, x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), radius: mix(from.radius, to.radius, t) }
}

/**
 * Draws a finished cigarette with all its flaws, or what is left of it when it is `burning`. `time` in
 * seconds moves drips and crumbs.
 */
export function drawCigarette(
  ink: Ink,
  cigarette: Cigarette,
  placement: CigarettePlacement,
  supplies: Supplies,
  time: number,
  burning?: Burning,
) {
  const { scale } = placement
  const { filter } = cigarette
  const { paper, tobacco } = supplies
  const whole = traceCigarette(cigarette, placement)
  const spine = burning ? [...whole.slice(0, Math.floor(burning.left)), alongSpine(whole, burning.left)] : whole
  const mouth = spine[0]!
  const lit = spine[spine.length - 1]!
  /** `i` picks one of the colours of the mix. */
  const strand = (at: Point, angle: number, length: number, i: number) =>
    ink.strand(at.x, at.y, angle, length * tobacco.length * scale, tobacco.strands[i % tobacco.strands.length]!, 2.4 * scale)

  // Tobacco sticking out of the lit end, more of it when packed too hard.
  const squeezed = clamp(average(cigarette.packing) - 3.2, 0, 2)
  if (!burning && average(cigarette.tobacco) > 0.2)
    for (let i = 0; i < 4 + squeezed * 16; i++) {
      const across = noise(i) * 2 - 1
      const from = beside(lit, across * 0.8)
      const out = (squeezed * 8 * noise(i + 20)) * scale
      strand({ x: from.x + Math.cos(lit.angle) * out, y: from.y + Math.sin(lit.angle) * out }, lit.angle + across * 0.7, 9 + squeezed * 10, i)
    }
  // Without a filter it falls out of the mouth end.
  if (!filter)
    for (let i = 0; i < 18; i++) {
      const from = beside(mouth, noise(i) * 1.6 - 0.8)
      const fall = i % 2 ? (time * 50 * (0.4 + noise(i + 9)) + noise(i + 50) * 90) % 90 : 0
      strand({ x: from.x - noise(i + 30) * 14 * scale, y: from.y + fall * scale }, noise(i + 60) * 3, 11, i)
    }
  const isCrooked = sticksOut(cigarette)
  if (isCrooked && filter && supplies.filter) {
    const item = supplies.filter
    const crooked = Math.sin(filter.angle) * 1.1
    // As thick as the cigarette, and crooked from where it comes out.
    ink.inside(mouth, mouth.angle + crooked, () => {
      ink.ctx.translate(((FILTER_IN - FILTER_OUT) / 2) * scale, 0)
      drawFilterShape(ink, item, scale, Math.max(8, mouth.radius / scale), FILTER_OUT + FILTER_IN)
    })
  }

  if (burning) drawAsh(ink, whole, burning)

  // The paper, with an outline that follows every lump.
  const upper = spine.map((slice, i) => ink.wobble(beside(slice, -1), i, 0.12))
  const lower = spine.map((slice, i) => ink.wobble(beside(slice, 1), i + 100, 0.12))
  const outline = [...upper, ...lower.reverse()]
  ink.polygon(outline, paper.rolled, 3.8)
  ink.ctx.save()
  ink.ctx.beginPath()
  for (const point of outline) ink.ctx.lineTo(point.x, point.y)
  ink.ctx.clip()
  drawRolledPicture(ink, paper, spine)
  shadeRoll(ink, spine, paper.shade)
  drawTobaccoThrough(ink, tobacco, spine, cigarette.tobacco, scale)
  drawPaperMarks(ink, paper, spine)
  spine.forEach((slice) => {
    if (slice.soaked < 0.1) return
    ink.ctx.globalAlpha = clamp(slice.soaked, 0.3, 0.6)
    ink.line([beside(slice, -0.9), beside(slice, 0.95)], 7 * scale, '#9fc6d6')
    ink.ctx.globalAlpha = 1
  })
  if (filter && supplies.filter && filter.at >= FILTER_END && filter.at * SLICES < spine.length) {
    // Swallowed: it shows through the paper.
    const item = supplies.filter
    const slice = spine[clamp(Math.round(filter.at * SLICES), 0, spine.length - 1)]!
    ink.ctx.globalAlpha = 0.45
    ink.inside(slice, slice.angle + Math.sin(filter.angle) * 1.2, () => drawFilterShape(ink, item, scale, 9))
    ink.ctx.globalAlpha = 1
  }
  ink.ctx.restore()

  for (let i = 1; i < spine.length - 1; i++)
    if (!spine[i]!.open) ink.line([beside(spine[i]!, SEAM), beside(spine[i + 1]!, SEAM)], 1.1 * scale, paper.seam)
  for (let i = 3; i < spine.length; i += 6) {
    const slice = spine[i]!
    if (slice.soaked < 0.15) continue
    const from = beside(slice, 1)
    const fall = ((time * 40 + noise(i) * 60) % 70) * scale
    ink.shape(() => ink.ctx.ellipse(from.x, from.y + fall, 3.5 * scale, 5 * scale, 0, 0, 7), '#7cc0ea', 2)
  }

  for (const [from, to] of openStretches(spine)) drawBurst(ink, cigarette, spine, from, to, scale, supplies)

  cigarette.rips.forEach((rip, index) => {
    const slice = spine[clamp(Math.floor(rip.at * SLICES), 1, SLICES - 2)]
    if (!slice) return
    const at = beside(slice, index % 2 ? 0.25 : -0.1)
    const size = (5 + rip.depth * 9) * Math.sqrt(EXAGGERATION) * scale
    ink.inside(at, slice.angle, () => {
      const corners = [[-1, 0], [-0.3, -0.7], [0.2, -0.4], [1, 0], [0.3, 0.7], [-0.2, 0.4]] as const
      ink.polygon(corners.map(([x, y]) => ({ x: x * size, y: y * size })), tobacco.dark, 2.4)
    })
    strand({ x: at.x, y: at.y - 4 * scale }, 1, 14, index)
    strand({ x: at.x + 3 * scale, y: at.y + 3 * scale }, 2.4, 11, index + 1)
  })
  if (filter && supplies.filter && filter.at < FILTER_END && !isCrooked) drawFilterInside(ink, supplies.filter, spine, scale)
  if (burning) drawEmber(ink, lit, burning)
  else if (cigarette.tobacco[SLICES - 1]! > 0.3) drawCutEnd(ink, lit, tobacco, scale)
}

/** Whether the filter was put in at the right end, but so crooked that it does not fit inside the paper. */
export const sticksOut = ({ filter }: Pick<Cigarette, 'filter'>) => filter !== null && filter.at < FILTER_END && Math.abs(filter.angle) > 0.05

/** A filter within the paper, level with its end. `slices` are those of everything rolled up, `there` is how far it is in, from 0 to 1. */
export function drawFilterInside(ink: Ink, filter: Filter, slices: Slice[], scale: number, there = 1) {
  const { ctx } = ink
  const run = slices.slice(0, FILTER_SLICES + 1)
  const [end, inner] = [run[0], run[run.length - 1]]
  if (!there || !end || !inner || run.length < 2) return
  ctx.save()
  ctx.globalAlpha = there
  if (filter.art === 'light')
    ink.inside(end, end.angle, () => {
      ctx.translate(20 * scale, 0)
      drawFilterShape(ink, filter, scale, end.radius / scale)
    })
  else {
    ink.polygon([...run.map((slice) => beside(slice, -1)), ...[...run].reverse().map((slice) => beside(slice, 1))], filter.body, 3.8)
    const stripe = run[run.length - 2]!
    ink.line([beside(stripe, -0.86), beside(stripe, 0.86)], 2.6 * scale, filter.detail)
  }
  ctx.restore()
}

/** The lit end before it is lit: tobacco, cut off straight. */
function drawCutEnd(ink: Ink, end: SpinePoint, { strands, dark }: Tobacco, scale: number) {
  const r = end.radius
  ink.inside(end, end.angle, () => {
    ink.shape(() => ink.ctx.ellipse(0, 0, 0.3 * r, r, 0, 0, 7), strands[0]!, 3)
    for (let i = 0; i < 6; i++) ink.strand((noise(i + 5) - 0.5) * 0.3 * r, (noise(i + 15) - 0.5) * 1.4 * r, noise(i + 25) * 3, 5 * scale, i % 2 ? dark : strands[i % strands.length]!, 1.8 * scale)
  })
}

/** The shaded underside of something rolled up. Call it clipped to the paper. */
export function shadeRoll(ink: Ink, slices: Slice[], colour: string) {
  const { ctx } = ink
  ctx.globalAlpha = 0.6
  ctx.beginPath()
  for (const slice of slices) {
    const { x, y } = beside(slice, 0.5)
    ctx.lineTo(x, y)
  }
  for (const slice of [...slices].reverse()) {
    const { x, y } = beside(slice, 1.1)
    ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = colour
  ctx.fill()
  ctx.globalAlpha = 1
}

/** The grey end, still in the shape of what burnt. */
function drawAsh(ink: Ink, whole: SpinePoint[], { left, ash }: Burning) {
  if (ash < 0.3) return
  const from = Math.floor(left)
  // Ash is a little shorter than what it was.
  const run = whole.slice(from, from + 1 + Math.max(1, Math.round(ash * 0.8)))
  if (run.length < 2) return
  // The longer it gets, the more it hangs down.
  const hang = clamp((ash - 3) / 7, 0, 1) * 0.3
  for (let i = 1; i < run.length; i++) {
    const [last, slice] = [run[i - 1]!, whole[from + i]!]
    const long = Math.hypot(slice.x - whole[from + i - 1]!.x, slice.y - whole[from + i - 1]!.y)
    const angle = last.angle + (Math.cos(last.angle) < 0 ? -hang : hang)
    run[i] = { ...slice, angle, x: last.x + Math.cos(angle) * long, y: last.y + Math.sin(angle) * long }
  }
  const upper = run.map((slice, i) => ink.wobble(beside(slice, -0.86), i + 200, 0.4))
  const lower = run.map((slice, i) => ink.wobble(beside(slice, 0.86), i + 230, 0.4))
  ink.polygon([...upper, ...lower.reverse()], '#a7a2a8', 3)
  run.forEach((slice, i) => {
    if (i % 2) ink.line([beside(slice, 0.7), beside(slice, -0.6)], 2 * ink.unit, '#6d6870')
  })
}

function drawEmber(ink: Ink, end: SpinePoint, { glow, lit }: Burning) {
  const { ctx } = ink
  if (glow > 0.25) {
    ctx.globalAlpha = Math.min(1, glow) * 0.28
    ink.shape(() => ctx.arc(end.x, end.y, end.radius * (2.4 + glow * 1.6), 0, 7), '#ff8a2a', 0)
    ctx.globalAlpha = 1
  }
  const width = Math.max(3 * ink.unit, end.radius * (0.32 + glow * 0.3))
  const across = [beside(end, 0.98), beside(end, -0.98)]
  ink.limb(across, width, glow > 0.5 ? '#ffb52e' : glow > 0.2 ? '#f0642a' : lit ? '#a8381c' : '#5a4a48')
  if (glow > 0.55) ink.line([beside(end, 0.6), beside(end, -0.6)], width * 0.45, '#fff0a0')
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
  const colours = supplies.tobacco.strands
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
      ink.strand(at.x, at.y, slice.angle + noise(i * 5 + j) * 3, 12 * supplies.tobacco.length * scale, colours[j % colours.length]!, 2.4 * scale)
    }
  })
}

/** Tobacco showing through the paper. `amounts` holds the strands in each slice. */
export function drawTobaccoThrough(ink: Ink, { strands, length }: Tobacco, slices: Slice[], amounts: number[], scale: number) {
  ink.ctx.globalAlpha = 0.05
  for (let i = 3; i < slices.length - 1; i++) {
    if (amounts[i]! < 0.3) continue
    const slice = slices[i]!
    const at = beside(slice, noise(i + 210) * 1.5 - 0.75)
    ink.strand(at.x, at.y, slice.angle + noise(i + 260) * 1.6 - 0.8, 12 * length * scale, strands[i % strands.length]!, 2.2 * scale)
  }
  ink.ctx.globalAlpha = 1
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

/** How brightly the bicycle light shines, from 0 to 1: on and off again in two seconds, or always on for people who asked for less motion. */
const shining = (time: number) => (calm.matches ? 1 : clamp(0.65 + 1.6 * Math.cos(time * Math.PI), 0, 1))

/** A red rear light. The lens is at the mouth end, a little fatter than the cigarette. */
function drawBicycleLight(ink: Ink, { body, detail }: Filter, scale: number, r: number) {
  const { ctx } = ink
  const lit = shining(ink.time)
  const wide = 1.25 * r
  if (lit > 0) {
    const far = 20 * scale + 2.2 * r
    const glow = ctx.createRadialGradient(-14 * scale, 0, 0, -14 * scale, 0, far)
    glow.addColorStop(0, `rgba(255, 40, 40, ${0.75 * lit})`)
    glow.addColorStop(0.45, `rgba(255, 40, 40, ${0.32 * lit})`)
    glow.addColorStop(1, 'rgba(255, 40, 40, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(-14 * scale, 0, far, 0, 7)
    ctx.fill()
  }
  ink.shape(() => ctx.roundRect(-6 * scale, -r, 22 * scale, 2 * r, 3 * scale), body, 2.8)
  const lens = () => ctx.roundRect(-20 * scale, -wide, 14 * scale, 2 * wide, [8 * scale, 1.5 * scale, 1.5 * scale, 8 * scale])
  ink.shape(lens, lit > 0.5 ? '#ff3b34' : '#a3141d', 2.8)
  // The ribs of the lens, and the lamp behind them.
  for (const y of [-0.5, 0, 0.5]) ink.line([{ x: -17 * scale, y: y * wide }, { x: -8 * scale, y: y * wide }], 1.3 * scale, lit > 0.5 ? detail : '#7d0d15')
  if (lit > 0.5) ink.shape(() => ctx.ellipse(-14 * scale, 0, 3.4 * scale, 0.5 * wide, 0, 0, 7), '#fff1d6', 0)
  else ink.line([{ x: -16 * scale, y: -0.6 * wide }, { x: -11 * scale, y: -0.7 * wide }], 1.8 * scale, '#e98d8d')
  ink.shape(() => ctx.roundRect(-7.5 * scale, -1.12 * wide, 4.5 * scale, 2.24 * wide, 1.5 * scale), body, 2.4)
}

/** A filter lying along the x axis around the origin, `length` units long. Its left end is the mouth end. */
export function drawFilterShape(ink: Ink, filter: Filter, scale: number, radius = 8, length = 32) {
  const { art, body, detail } = filter
  const { ctx } = ink
  const r = radius * scale
  if (art === 'light') return drawBicycleLight(ink, filter, scale, r)
  ink.shape(() => ctx.roundRect((-length / 2) * scale, -r, length * scale, 2 * r, 3 * scale), body, 2.8)
  ctx.fillStyle = detail
  ctx.fillRect((length / 2 - 12) * scale, -r + 1.4 * ink.unit, 2.6 * scale, 2 * r - 2.8 * ink.unit)
}
