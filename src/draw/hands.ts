import type { HandLook } from '../character'
import type { Point } from '../maths'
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
  ink.limb([at(0.62, 1.32), at(1.32, 1.12)], 0.2 * size, look.cuff)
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
  ink.limb([at(0.7, 1.86), at(1.3, 1.56)], 0.2 * size, look.cuff)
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
