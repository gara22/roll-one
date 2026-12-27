import type { HandLook } from '../character'
import { clamp, mix, noise, type Point } from '../maths'
import type { Drinking } from '../mouth/drinking'
import type { Vessel } from '../places/place'
import type { Spot, View } from '../view'
import { drawArm, drawWrist } from './hands'
import { INK, type Ink } from './ink'

const FOAM = '#fff8ea'
const HANDLE = '#d7e6e8'
/** Height of the glass in table units. */
const TALL = 96
/** Half the width of what the beer is in, at the bottom and at the rim, and the colour of its sides. */
const SHAPES: Record<Vessel, { bottom: number; rim: number; side: string }> = {
  glass: { bottom: 31, rim: 35, side: '205, 228, 235' },
  'plastic cup': { bottom: 24, rim: 37, side: '244, 248, 250' },
}
/** Heights of the ridges around a plastic cup. */
const RIDGES = [-22, -34, -70]

const smooth = (t: number) => t * t * (3 - 2 * t)

/** An ellipse seen on the glass: its bottom or its rim. */
interface Ring extends Point {
  rx: number
  ry: number
}

const mixRing = (from: Ring, to: Ring, t: number): Ring => ({
  x: mix(from.x, to.x, t),
  y: mix(from.y, to.y, t),
  rx: mix(from.rx, to.rx, t),
  ry: mix(from.ry, to.ry, t),
})

const trace = (ink: Ink, ring: Ring) => ink.ctx.ellipse(ring.x, ring.y, ring.rx, ring.ry, 0, 0, 7)

/** A row of foam bubbles from left to right. */
function drawFoam(ink: Ink, left: number, right: number, y: number, size: number, wave: (i: number) => number) {
  const { ctx } = ink
  for (const [edge, colour] of [
    [3 * ink.unit, INK],
    [0, FOAM],
  ] as const) {
    ctx.fillStyle = colour
    ctx.beginPath()
    for (let x = left, i = 0; x <= right + size; x += size * 1.1, i++) {
      const at = y - (i % 2) * size * 0.35 + wave(i)
      ctx.moveTo(x + size + edge, at)
      ctx.arc(x, at, size + edge, 0, 7)
    }
    ctx.fill()
  }
}

/** The glass standing on the table. */
export function drawStandingGlass(ink: Ink, spot: Spot, { level, foam }: Pick<Drinking, 'level' | 'foam'>, vessel: Vessel = 'glass') {
  const { bottom, rim, side } = SHAPES[vessel]
  const { ctx } = ink
  const { x, y, scale: u } = spot
  ink.shape(() => ctx.ellipse(x, y, 46 * u, 15 * u, 0, 0, 7), 'rgba(43, 15, 10, 0.28)', 0)
  if (vessel === 'glass')
    ink.limb(
      [
        { x: x + 30 * u, y: y - 72 * u },
        { x: x + 56 * u, y: y - 66 * u },
        { x: x + 54 * u, y: y - 28 * u },
        { x: x + 28 * u, y: y - 22 * u },
      ],
      9 * u,
      HANDLE,
    )
  const top = y - (4 + level * (TALL - 4)) * u
  const half = (at: number) => (bottom + ((rim - bottom) * (y - at)) / (TALL * u)) * u
  const box = (from: number) => [
    { x: x - half(from), y: from },
    { x: x + half(from), y: from },
    { x: x + bottom * u, y },
    { x: x - bottom * u, y },
  ]
  const outline = box(y - TALL * u).map((point, i) => ink.wobble(point, i + 300, 0.6))
  ink.polygon(outline, `rgba(${side}, 0.55)`, 0)
  if (level > 0) ink.polygon(box(top), '#f0a92b', 0)
  ink.polygon(
    [
      { x: x - 23 * u, y: y - 82 * u },
      { x: x - 14 * u, y: y - 82 * u },
      { x: x - 13 * u, y: y - 13 * u },
      { x: x - 21 * u, y: y - 13 * u },
    ],
    level > 0.8 ? '#ffd36b' : 'rgba(255, 255, 255, 0.45)',
    0,
  )
  // A full glass has its foam above the rim, any other one inside it.
  if (level > 0 && level < 0.95) drawFoam(ink, x - half(top) + 6 * u, x + half(top) - 12 * u, top, 6 * u, () => 0)
  ink.polygon(outline, 'rgba(0, 0, 0, 0)', 3.5)
  if (vessel === 'plastic cup') {
    for (const ridge of RIDGES) {
      const across = half(y + ridge * u) - 2 * ink.unit
      ink.line([{ x: x - across, y: y + ridge * u }, { x: x + across, y: y + ridge * u }], 1.6 * ink.unit, 'rgba(43, 15, 10, 0.4)')
    }
    ink.limb([{ x: x - rim * u, y: y - TALL * u }, { x: x + rim * u, y: y - TALL * u }], 3.5 * u, '#f4f8fa')
  }
  if (level < 0.95 && foam < 0.3) return
  ink.shape(() => {
    ctx.moveTo(x - 39 * u, y - 90 * u)
    for (let i = 0; i < 5; i++) ctx.arc(x + (-30 + i * 15) * u, y - 103 * u - (i % 2) * 7 * u, (13 + foam * 5) * u, Math.PI, 0)
    ctx.lineTo(x + 39 * u, y - 90 * u)
    ctx.closePath()
  }, FOAM, 3)
}

/**
 * The glass on its way to the mouth and at it, where you look out through its bottom. `aside` runs
 * from 0 to 1 when a cigarette needs room next to it.
 */
export function drawHeldGlass(ink: Ink, view: View, look: HandLook, spot: Spot, drinking: Drinking, aside: number, time: number, vessel: Vessel) {
  const { ctx } = ink
  const { width, height, closeUp: u } = view
  const shape = SHAPES[vessel]
  const { level, foam, sipping } = drinking
  const middle = width / 2
  // First the hand reaches for the glass, then both come up.
  const reach = smooth(clamp(drinking.raised / 0.3, 0, 1))
  const q = smooth(clamp((drinking.raised - 0.2) / 0.8, 0, 1))
  if (q === 0) drawStandingGlass(ink, spot, drinking, vessel)

  const k = spot.scale
  const up = sipping * (1 - level * 0.6)
  const bottom = mixRing(
    { x: spot.x, y: spot.y, rx: shape.bottom * k, ry: 4 * k },
    { x: middle + 26 * u, y: height * mix(0.7, 0.36, up), rx: shape.bottom * 2.65 * u, ry: shape.bottom * 2.39 * u },
    q,
  )
  const rim = mixRing(
    { x: spot.x, y: spot.y - TALL * k, rx: shape.rim * k, ry: 5 * k },
    { x: middle + (smooth(aside) * 34 + 10) * u, y: height + mix(20, 90, up) * u, rx: 215 * u, ry: 80 * u },
    q,
  )
  rim.ry += Math.sin(q * Math.PI) * 50 * u
  /** From the glass's own units, with 0, 0 at the middle of its bottom, to the screen. */
  const at = (x: number, y: number): Point => {
    const t = -y / TALL
    return { x: mix(bottom.x, rim.x, t) + (x / 33) * mix(bottom.rx, rim.rx, t), y: mix(bottom.y, rim.y, t) }
  }

  const s = mix(k, 2 * u, q)
  const finger = Math.min(s, 1.55 * u)
  const away = (1 - reach) * 260 * u
  if (q > 0) {
    if (vessel === 'glass') ink.limb([at(30, -74), at(54, -68), at(52, -30), at(28, -24)], 9 * s, HANDLE)
    drawBody(ink, view, drinking, bottom, rim, at, s, q, time, vessel)
  }

  // The hand, with its fingers around the front.
  const wrist = at(44, -40)
  wrist.x += away
  const thick = mix(17, 24, q) * finger
  const fingers = [0, 1, 2, 3].map((i) => {
    const y = -68 + i * 17
    return [at(38, y + 3), at(mix(10, 28, q), y), at(mix(-11 + i * 3, 14 + i * 2, q), y + 2)].map((point) => ({ x: point.x + away, y: point.y }))
  })
  const heel = at(42, -38)
  heel.x += away
  // Tall enough for all four fingers to grow out of it.
  const tall = Math.max(30 * finger, Math.abs(at(0, -68).y - at(0, -17).y) / 2 + 12 * finger)
  const elbow = { x: Math.max(middle + 215 * u, wrist.x + 30 * u), y: height + 130 * u }
  const long = Math.hypot(elbow.x - heel.x, elbow.y - heel.y)
  const along = { x: (elbow.x - heel.x) / long, y: (elbow.y - heel.y) / long }
  const size = 53 * finger
  const down = 0.62 / Math.hypot(along.x / (mix(17, 32, q) * finger), along.y / tall)
  const end = { x: heel.x + along.x * down, y: heel.y + along.y * down }
  const arm = { palm: heel, wrist: { x: end.x + along.x * size * 0.5, y: end.y + along.y * size * 0.5 }, elbow, width: size }

  // A bare arm grows out of the bottom of the palm, but a sleeve comes over it.
  const round = mix(17, 32, q) * finger
  const half = Math.max(0, tall - round)
  if (!look.sleeve) {
    arm.palm = { x: heel.x, y: heel.y + half }
    arm.width *= 1.3
    drawArm(ink, look, arm)
  }
  for (const points of fingers) ink.limb(points, thick, look.skin)
  if (look.sleeve) ink.shape(() => ctx.ellipse(heel.x, heel.y, round, tall, 0, 0, 7), look.skin, 4)
  // There is no cuff to hide how long the palm gets on a wide screen, so this one is as wide at every finger.
  else ink.limb([{ x: heel.x, y: heel.y - half }, arm.palm], 2 * round, look.skin)
  // Without the outline in between, so the fingers belong to the palm.
  for (const [root] of fingers) ink.line([root!, { x: root!.x - 6 * finger, y: root!.y }], thick, look.skin)
  if (look.sleeve) drawArm(ink, look, arm)
  const across = { x: -along.y * size * 0.55, y: along.x * size * 0.55 }
  drawWrist(ink, look, arm, { x: end.x + across.x, y: end.y + across.y }, { x: end.x - across.x, y: end.y - across.y }, size * 1.2)

  // Foam that has had enough climbs over the rim.
  if (foam > 0.25 && level > 0 && q < 0.5)
    drawFoam(ink, rim.x - rim.rx, rim.x + rim.rx, rim.y - foam * 8 * s, (5 + foam * 6) * s, (i) => Math.sin(time * 6 + i) * foam * 2 * u)
}

function drawBody(
  ink: Ink,
  view: View,
  { level, foam, sipping }: Drinking,
  bottom: Ring,
  rim: Ring,
  at: (x: number, y: number) => Point,
  s: number,
  q: number,
  time: number,
  vessel: Vessel,
) {
  const { ctx } = ink
  const u = view.closeUp
  const outline = around(bottom, rim)
  const xs = outline.map(({ x }) => x)
  const ys = outline.map(({ y }) => y)
  const left = Math.min(...xs)
  const right = Math.max(...xs)
  const top = Math.min(...ys)
  const low = Math.max(...ys)
  const surface = mix(low, top, level * 0.9)

  ctx.save()
  ctx.beginPath()
  for (const { x, y } of outline) ctx.lineTo(x, y)
  ctx.clip()
  ctx.fillStyle = `rgba(${SHAPES[vessel].side}, ${mix(0.5, 0.28, q)})`
  ctx.fillRect(left, top, right - left, low - top)
  if (level > 0) {
    ctx.fillStyle = `rgba(240, 166, 38, ${mix(1, 0.9, q)})`
    ctx.beginPath()
    ctx.moveTo(left, low)
    for (let x = left; x < right + 14; x += 14)
      ctx.lineTo(x, surface + Math.sin((x * 0.03) / u + time * 5) * 2.5 * u * (1 + sipping))
    ctx.lineTo(right, low)
    ctx.fill()
    ctx.fillStyle = '#ffe08a'
    for (let i = 0; i < 14; i++) {
      const rise = (time * 0.35 * (1 + noise(i)) + noise(i + 30)) % 1
      ctx.beginPath()
      ctx.arc(mix(left, right, noise(i + 60)), mix(low, surface, rise), (1.5 + noise(i) * 2.5) * s, 0, 7)
      ctx.fill()
    }
    const size = (5 + foam * 20) * s * mix(1, 0.8, q)
    drawFoam(ink, left, right, surface, size, (i) => Math.sin(time * 6 + i) * foam * 2 * u)
  }
  ctx.restore()

  if (vessel === 'plastic cup')
    for (const ridge of RIDGES) {
      const ring = mixRing(bottom, rim, -ridge / TALL)
      ctx.beginPath()
      // Only the side that faces the player.
      ctx.ellipse(ring.x, ring.y, ring.rx, ring.ry, 0, 0.1, Math.PI - 0.1)
      ctx.lineWidth = 2.5 * ink.unit
      ctx.strokeStyle = 'rgba(43, 15, 10, 0.3)'
      ctx.stroke()
    }
  ink.shape(() => trace(ink, bottom), q > 0.3 ? 'rgba(255, 214, 120, 0.35)' : 'rgba(0, 0, 0, 0)', 3.5)
  if (vessel === 'plastic cup' && q > 0.3) ink.shape(() => trace(ink, { ...bottom, rx: bottom.rx * 0.72, ry: bottom.ry * 0.72 }), 'rgba(0, 0, 0, 0)', 2)
  ink.polygon(outline.map((point, i) => ink.wobble(point, i, 0.4)), 'rgba(0, 0, 0, 0)', 4)
  ink.line([at(-20, -84), at(-18, -16)], 6 * s, 'rgba(255, 255, 255, 0.55)')
  if (q < 0.75) ink.shape(() => trace(ink, rim), 'rgba(0, 0, 0, 0)', 3.5)
}

/** The outline around both rings: the smallest shape without dents that holds them. */
function around(...rings: Ring[]): Point[] {
  const points = rings.flatMap(({ x, y, rx, ry }) =>
    Array.from({ length: 28 }, (_, i) => {
      const turn = (i / 28) * 2 * Math.PI
      return { x: x + Math.cos(turn) * rx, y: y + Math.sin(turn) * ry }
    }),
  )
  points.sort((a, b) => a.x - b.x || a.y - b.y)
  const half = (list: Point[]) => {
    const kept: Point[] = []
    for (const point of list) {
      while (kept.length > 1) {
        const a = kept[kept.length - 2]!
        const b = kept[kept.length - 1]!
        if ((b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x) > 0) break
        kept.pop()
      }
      kept.push(point)
    }
    return kept.slice(0, -1)
  }
  return [...half(points), ...half([...points].reverse())]
}
