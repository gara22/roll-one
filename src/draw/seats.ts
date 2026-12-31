import { clamp, mix, type Point } from '../maths'
import { HOME_EDGE as EDGE, type View } from '../view'

/** Where a Friend is and how they sit or stand there, in the units of the pictures. */
export interface Seat extends Point {
  /** Which height of the Portrait is at `y`: where the table hides the rest, or their feet. */
  cut: number
  /** Their size: units per unit of the Portrait. */
  size: number
  /** How far they and their head lean, in radians. */
  lean: number
  head: number
  /** The hand with the glass, and Outside the one with the cigarette: -1 for the left of the screen, 1 for the right. */
  hand: -1 | 1
  /** `far` is behind the far edge of the table, `side` at one end of it, and `standing` is Outside. */
  kind: 'far' | 'side' | 'standing'
  /** At the table: where the foot of their glass is, how large it is, and where the other hand rests. */
  glass: Point & { scale: number }
  rest: Point
}

/** Room for the player's bubble above the heads on a phone, and for nothing on a wide screen, in pixels. */
const ABOVE = { phone: 104, wide: 6 }
/** The top of a head, in the units of the Portrait. */
const CROWN = 24
/** Sizes behind the far edge of the table. On a very short screen the heads would rather go behind the bubble than get tiny. */
const SIZES = { least: 0.33, most: 0.43 }
const CUT = 412
/** How far down the player's bubble reaches on a wide screen, in pixels. */
const BUBBLE = 100
/** At the ends of the table: the top of the heads, how much nearer they can sit, and how far the table widens for each unit of that. */
const SIDE = { top: -280, nearest: 70, slant: 0.45 }

/** Seats at the table for `count` Friends, from back to front. */
export function seatsAtTable(view: View, count: number): Seat[] {
  const { y, scale } = view.layer(1)
  const above = y - view.tipped + EDGE * scale - (view.isWide ? ABOVE.wide : ABOVE.phone)
  const size = Math.max(SIZES.least, Math.min(SIZES.most, above / scale / (CUT - CROWN)))
  const far = (x: number, hand: -1 | 1, part = 1): Seat => ({
    x, y: EDGE, cut: CUT, size: size * part, lean: 0, head: 0, hand, kind: 'far',
    glass: { x: x + hand * 50 * part, y: -166, scale: 0.6 },
    rest: { x: x - hand * 44 * part, y: -172 },
  })
  if (!view.isWide) return count === 1 ? [far(-28, -1)] : count === 2 ? [far(-98, 1), far(84, -1)] : [far(-4, 1, 0.85), far(-128, 1, 0.9), far(124, -1, 0.9)]
  // The middle is where the title of a Verdict is stamped.
  // They sit nearer when the player's bubble would cover their heads.
  const nearer = clamp((BUBBLE - y + view.tipped) / scale - SIDE.top, 0, SIDE.nearest)
  const side = (at: -1 | 1): Seat => ({
    x: at * (346 + nearer * SIDE.slant), y: -72 + nearer, cut: 440, size: 0.5, lean: -at * 0.06, head: -at * 0.1, hand: at === 1 ? -1 : 1, kind: 'side',
    glass: { x: at * (236 + nearer * SIDE.slant), y: -128 + nearer, scale: 0.66 },
    rest: { x: at * (306 + nearer * SIDE.slant), y: -88 + nearer },
  })
  return count === 1 ? [side(-1)] : count === 2 ? [side(-1), side(1)] : [far(-20, -1), side(-1), side(1)]
}

/** The door that they come out of, in the middle of the picture, and their size there. */
const DOOR = { y: -128, size: 0.2 }
/** Seconds from the door to their place, and between one and the next. */
const WALK = { takes: 2.2, apart: 0.9 }
/** Seconds after which everybody has arrived. */
const ARRIVED = 10

/**
 * Places Outside for `count` Friends, from back to front, `since` seconds after the player came out.
 * Whoever is not there yet is left out.
 */
export function placesOutside(view: View, count: number, since: number, calm: boolean): (Seat | null)[] {
  const at = (x: number, y: number, size: number): Seat => ({
    x, y, cut: 730, size, lean: 0, head: x < 0 ? 0.05 : -0.05, hand: x < 0 ? 1 : -1, kind: 'standing', glass: { x: 0, y: 0, scale: 0 }, rest: { x: 0, y: 0 },
  })
  const right = at(view.isWide ? 150 : 116, 52, 0.42)
  const left = at(view.isWide ? -128 : -112, 48, 0.42)
  // Somebody else smokes on the left when there is only one Friend.
  const places = count === 1 ? [right] : count === 2 ? [left, right] : [at(8, -14, 0.35), left, right]
  if (calm || since > ARRIVED) return places
  return places.map((place, i) => {
    const t = Math.min(1, (since - i * WALK.apart) / WALK.takes)
    if (t <= 0) return null
    if (t === 1) return place
    const way = t * t * (3 - 2 * t)
    const size = mix(DOOR.size, place.size, way)
    const step = since * 9 + i
    return { ...place, x: mix(0, place.x, way), y: mix(DOOR.y, place.y, way) - Math.abs(Math.sin(step)) * 7 * size, size, lean: Math.sin(step) * 0.05 }
  })
}
