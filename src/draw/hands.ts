import type { Character, HandLook } from '../character'
import { mix, noise, type Point } from '../maths'
import type { Ink } from './ink'

/** -1 for the left hand, 1 for the right one. */
export type Side = -1 | 1

interface Pose {
  /** Where the thumb presses. */
  tip: Point
  side: Side
  /** Size of the hand: pixels per 100 table units. */
  size: number
  /** Bottom of the screen, where the arm goes out of view. */
  floor: number
}

/** Hands reach in steeply, so that the sleeves stay in the picture on a narrow phone. */
const NARROW = 0.82

const place =
  ({ tip, side, size }: Pose) =>
  (x: number, y: number): Point => ({ x: tip.x + side * x * NARROW * size, y: tip.y + y * size })

function nail(ink: Ink, at: Point, angle: number, size: number, colour: string) {
  ink.inside(at, angle, () =>
    ink.shape(() => ink.ctx.roundRect(-0.075 * size, -0.1 * size, 0.15 * size, 0.18 * size, 0.07 * size), colour, 2.2),
  )
}

/** The end of a sleeve, across the wrist from `a` to `b`. `hand` is any point on the hand's side of it. */
export function drawCuff(ink: Ink, look: HandLook, a: Point, b: Point, hand: Point, size: number) {
  if (look.cuffStyle === 'neat') return ink.limb([a, b], 0.2 * size, look.cuff)
  const long = Math.hypot(b.x - a.x, b.y - a.y)
  let out = { x: (b.y - a.y) / long, y: (a.x - b.x) / long }
  if (out.x * (hand.x - a.x) + out.y * (hand.y - a.y) < 0) out = { x: -out.x, y: -out.y }
  /** `along` runs from 0 at `a` to 1 at `b`, and `over` how far it hangs over the hand. */
  const at = (along: number, over: number): Point => ({
    x: mix(a.x, b.x, along) + out.x * over * size,
    y: mix(a.y, b.y, along) + out.y * over * size,
  })
  const teeth = 9
  const edge = Array.from({ length: teeth + 1 }, (_, i) => at(mix(-0.14, 1.14, i / teeth), (i % 2 ? 0.34 : 0.17) + noise(i + 7) * 0.1))
  ink.polygon([at(-0.16, -0.12), ...edge, at(1.16, -0.12)], look.cuff)
  for (const along of [0.15, 0.4, 0.65, 0.9]) ink.line([at(along, -0.04), at(along + 0.02, 0.12)], 0.03 * size, look.sleeveFold)
}

/** The fingers behind what is held. Draw these first, then the thing, then `drawThumb`. */
export function drawFingers(ink: Ink, look: HandLook, pose: Pose, reach: 'flat' | 'grip' = 'flat') {
  const at = place(pose)
  const width = 0.25 * pose.size
  if (reach === 'grip') {
    const fingers: [number, number][] = [
      [0.55, 0.42],
      [0.3, 0.2],
      [0.02, -0.02],
    ]
    fingers.forEach(([x, y], i) => {
      ink.limb([at(0.95, y + 0.65), at(x + 0.2, y + 0.02), at(x - 0.18, y - 0.06)], width, look.skin)
      if (i > 0) ink.line([at(x - 0.1, y - 0.04), at(x - 0.18, y - 0.06)], width, look.stain)
    })
    return
  }
  for (const [x, y] of [
    [0.75, -0.1],
    [0.5, -0.3],
    [0.2, -0.38],
  ] as const)
    ink.limb([at(1, 0.55), at(x + 0.28, y + 0.12), at(x - 0.05, y)], width, look.skin)
}

/** The palm, the thumb on top and the sleeve. */
export function drawThumb(ink: Ink, look: HandLook, pose: Pose) {
  const at = place(pose)
  const { size, side, tip, floor } = pose
  const wrist = at(0.98, 1.3)
  // The sleeve runs down and outwards until it is off the screen.
  const drop = Math.max(floor + size - wrist.y, size)
  const elbow = { x: wrist.x + side * drop * 0.12, y: wrist.y + drop }
  ink.limb([wrist, elbow], 0.8 * size, look.sleeve)
  const length = Math.hypot(elbow.x - wrist.x, elbow.y - wrist.y)
  for (let along = 0.55 * size; along < length; along += 0.5 * size) {
    const x = wrist.x + ((elbow.x - wrist.x) * along) / length
    const y = wrist.y + ((elbow.y - wrist.y) * along) / length
    ink.line([{ x: x - 0.3 * size, y: y + 0.1 * size }, { x: x + 0.06 * size, y: y - 0.02 * size }], 0.03 * size, look.sleeveFold)
  }
  ink.shape(() => {
    const p = at(0.84, 0.82)
    ink.ctx.ellipse(p.x, p.y, 0.4 * size, 0.46 * size, -side * 0.5, 0, 7)
  }, look.skin)
  drawCuff(ink, look, at(0.62, 1.32), at(1.32, 1.12), at(0.84, 0.82), size)
  const knuckle = at(0.72, 0.8)
  ink.limb([knuckle, at(0.32, 0.5), at(0, 0.12)], 0.27 * size, look.skin)
  ink.line([at(0.8, 0.86), at(0.5, 0.65)], 0.27 * size - 1, look.skin)
  if (look.ring) ink.limb([at(0.4, 0.42), at(0.24, 0.58)], 0.05 * size, look.ring)
  nail(ink, { x: tip.x + side * 0.02 * size, y: tip.y + 0.12 * size }, -side * 0.65, size, look.nail)
  for (const y of [0.62, 0.76]) ink.line([at(0.92, y), at(1.06, y + 0.03)], 0.02 * size, look.stain)
}

/** A pointing right hand, for showing a move. The fingertip is at `tip`. */
export function drawPointing(ink: Ink, look: HandLook, tip: Point, size: number) {
  const at = (x: number, y: number): Point => ({ x: tip.x + x * size, y: tip.y + y * size })
  ink.limb([at(0.95, 1.75), at(2.4, 5.2)], 0.72 * size, look.sleeve)
  ink.shape(() => {
    const p = at(0.72, 1.2)
    ink.ctx.ellipse(p.x, p.y, 0.46 * size, 0.52 * size, -0.45, 0, 7)
  }, look.skin)
  drawCuff(ink, look, at(0.7, 1.86), at(1.3, 1.56), at(0.72, 1.2), size)
  for (const [x, y] of [
    [1.02, 0.78],
    [0.8, 0.68],
    [0.58, 0.66],
  ] as const)
    ink.limb([at(x, y + 0.22), at(x - 0.08, y), at(x - 0.12, y + 0.2)], 0.23 * size, look.skin)
  ink.limb([at(0.55, 1.05), at(0.24, 0.55), at(0.02, 0.12)], 0.27 * size, look.skin)
  ink.line([at(0.66, 1.2), at(0.36, 0.75)], 0.27 * size - 1, look.skin)
  ink.limb([at(0.4, 1.4), at(0.18, 1.08), at(0.22, 0.86)], 0.24 * size, look.skin)
  ink.line([at(0.6, 1.4), at(0.36, 1.32)], 0.24 * size - 1, look.skin)
  nail(ink, at(0.02, 0.1), -0.45, size, look.nail)
}

/** Both hands held up, for choosing a Character. They fill a picture of `width` by `height`. */
export function drawOpenHands(ink: Ink, { hands, colours }: Character, width: number, height: number, time: number) {
  const { ctx } = ink
  const size = Math.min(height / 3.1, width / 5.2)
  ink.begin(size / 72, time)
  const stripe = 0.62 * size
  ctx.fillStyle = colours[0]
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = colours[1]
  for (let x = (width / 2) % (2 * stripe) - 2 * stripe; x < width; x += 2 * stripe) ctx.fillRect(x, 0, stripe, height)
  // High enough to keep the sleeves above the name.
  const y = Math.max(0.85 * size, height * 0.38 - 40) + Math.sin(time * 2) * 0.04 * size
  for (const side of [-1, 1] as const) drawOpenHand(ink, hands, { x: width / 2 + side * 1.2 * size, y }, size, side, height)
}

/** The back of an open hand, with the fingers up. While it drums on the table, `drum` is the time in seconds. */
export function drawOpenHand(ink: Ink, look: HandLook, middle: Point, size: number, side: Side, floor: number, drum: number | null = null) {
  const at = (x: number, y: number): Point => ({ x: middle.x + side * x * size, y: middle.y + y * size })
  const drop = Math.max(4, (floor - middle.y) / size + 1)
  /** The middle of the arm, `down` hand sizes below the hand. */
  const arm = (down: number) => 0.2 + (down - 1.25) * 0.22
  ink.limb([at(arm(1.4), 1.4), at(arm(drop), drop)], 1.08 * size, look.sleeve)
  for (let down = 1.9; down < drop; down += 0.45)
    ink.line([at(arm(down) - 0.44, down + 0.02), at(arm(down) + 0.02, down - 0.12)], 0.04 * size, look.sleeveFold)
  if (look.zip) ink.line([at(arm(1.7) + 0.3, 1.7), at(arm(drop) + 0.3, drop)], 0.08 * size, look.zip)

  const fingers = [
    [-0.5, 0.42],
    [-0.17, 0.62],
    [0.16, 0.6],
    [0.49, 0.4],
  ] as const
  fingers.forEach(([x, length], i) => {
    const lifted = drum === null ? 0 : Math.max(0, Math.sin(drum * 11 + i * 0.9))
    const tip = at(x * 1.12, -0.05 - length * (1 - lifted * 0.35))
    ink.limb([at(x, 0.5), tip], 0.27 * size, look.skin)
    // The two fingers that hold the cigarette.
    if (i < 2) ink.line([tip, { x: tip.x, y: tip.y + 0.12 * size }], 0.24 * size, look.stain)
    nail(ink, tip, 0, size, look.nail)
    if (i === 2 && look.ring) ink.limb([at(x * 1.05 - 0.09, 0.12), at(x * 1.05 + 0.09, 0.12)], 0.08 * size, look.ring)
  })
  const palm = at(0, 0.7)
  ink.shape(() => ink.ctx.ellipse(palm.x, palm.y, 0.68 * size, 0.52 * size, 0, 0, 7), look.skin)
  // Without the outline in between, so the fingers belong to the hand.
  const roots = at(0, 0.52)
  ink.shape(() => ink.ctx.ellipse(roots.x, roots.y, 0.58 * size, 0.35 * size, 0, 0, 7), look.skin, 0)
  // The thumb is on the inside.
  ink.limb([at(-0.45, 0.85), at(-0.95, 0.4)], 0.28 * size, look.skin)
  ink.line([at(-0.3, 0.88), at(-0.6, 0.71)], 0.27 * size - 1, look.skin)
  nail(ink, at(-0.95, 0.4), -side * 0.85, size, look.nail)
  drawCuff(ink, look, at(-0.46, 1.36), at(0.72, 1.22), palm, size * 1.25)
}

/** The right hand, held as if there were a glass in it. `closed` is how tightly, from 0 to 1. */
export function drawGrasp(ink: Ink, look: HandLook, middle: Point, size: number, floor: number, closed: number) {
  const at = (x: number, y: number): Point => ({ x: middle.x + x * size, y: middle.y + y * size })
  const drop = Math.max(2, (floor - middle.y) / size + 1)
  // Seen from above: the fingers go around the far side of what is not there, the thumb around the near side.
  const fingers = [3, 2, 1, 0].map((i) => [
    at(0.42, 0.1 + i * 0.08),
    at(0.12 - i * 0.02, mix(-0.72, -0.56, closed) + i * 0.15),
    at(mix(-0.5, -0.4, closed) + i * 0.03, mix(-0.84, -0.66, closed) + i * 0.17),
    at(mix(-0.86, -0.7, closed) + i * 0.05, mix(-0.5, -0.36, closed) + i * 0.15),
  ])
  for (const points of fingers) ink.limb(points, 0.26 * size, look.skin)
  const wrist = at(0.78, 1)
  const elbow = at(0.78 + (drop - 1) * 0.2, drop)
  ink.limb([at(0.86, 1.25), elbow], 0.94 * size, look.sleeve)
  const palm = at(0.5, 0.28)
  ink.shape(() => ink.ctx.ellipse(palm.x, palm.y, 0.44 * size, 0.72 * size, -0.25, 0, 7), look.skin)
  for (const [root, next] of fingers) ink.line([root!, { x: mix(root!.x, next!.x, 0.35), y: mix(root!.y, next!.y, 0.35) }], 0.26 * size - 1, look.skin)
  drawCuff(ink, look, at(0.34, 1.12), at(1.24, 0.92), { x: wrist.x, y: palm.y }, size * 1.15)
  const tip = at(mix(-0.56, -0.44, closed), mix(0.5, 0.38, closed))
  ink.limb([at(0.42, 0.55), at(-0.1, 0.72), tip], 0.29 * size, look.skin)
  ink.line([at(0.5, 0.5), at(0.16, 0.63)], 0.29 * size - 1, look.skin)
  nail(ink, tip, -1, size, look.nail)
}
