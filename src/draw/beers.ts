import { clamp, mix, type Point } from '../maths'
import { type Drinking, SERVED } from '../mouth/drinking'
import type { OutsideSettings, PlaceSettings } from '../places/place'
import type { Spot, View } from '../view'
import { MIDDLE_DEPTH } from './backdrop'
import { drawStandingGlass } from './glass'
import { type Ink, INK } from './ink'

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Where the player's glasses stand, in table units: at their right elbow, clear of what Rolling needs. */
interface Elbow {
  /** The glass to drink from. */
  beer: Point
  /** The empty ones behind it zigzag away from the player: the nearest two, and how much further each next pair is. */
  empties: { left: number; right: number; y: number; apart: number }
}
/** A phone has so little room beside the paper that the handle of the glass is off the screen. */
const PHONE: Elbow = { beer: { x: 364, y: 282 }, empties: { left: 356, right: 380, y: 206, apart: 28 } }
const WIDE: Elbow = { beer: { x: 396, y: 282 }, empties: { left: 364, right: 388, y: 206, apart: 27 } }
const elbow = (view: View) => (view.isWide ? WIDE : PHONE)
/** More empty glasses than this would reach the Friends. */
const MOST_EMPTIES = 6
/** They are drawn smaller than they would be there, for the same reason. */
const SMALLER = 0.74
const EMPTY = { level: 0, foam: 0, ash: 0 }

/** Where on the table the glass stands that the player drinks from. */
export const beerPlace = (view: View) => elbow(view).beer

/** Where on the table each empty glass stands, from near to far. */
function emptyPlace(view: View, i: number): Point {
  const { left, right, y, apart } = elbow(view).empties
  const at = Math.min(i, MOST_EMPTIES - 1)
  return { x: at % 2 ? right : left, y: y - at * apart }
}

/** The player's empty glasses, and the one that is on its way to them. */
export function drawEmpties(ink: Ink, view: View, drinking: Drinking) {
  const { serving, empties } = drinking
  const glasses = Array.from({ length: Math.min(empties, MOST_EMPTIES) }, (_, i) => ({ ...emptyPlace(view, i), up: 0, size: SMALLER }))
  if (serving !== null && serving < SERVED.cleared) {
    const from = beerPlace(view)
    const to = emptyPlace(view, empties)
    const t = smooth(serving / SERVED.cleared)
    glasses.push({ x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), up: Math.sin(t * Math.PI) * 30, size: mix(1, SMALLER, t) })
  }
  // The nearer ones hide the ones behind them.
  for (const { x, y, up, size } of glasses.sort((a, b) => a.y - b.y)) {
    const spot = view.at(x, y, up)
    drawStandingGlass(ink, { ...spot, scale: spot.scale * size }, EMPTY)
  }
}

/** The beer to drink from Outside, while nobody holds it. */
export function drawBeerOutside(ink: Ink, view: View, drinking: Drinking, { beer, beerAt }: OutsideSettings) {
  if (beer && drinking.raised === 0) drawStandingGlass(ink, view.at(beerAt.x, beerAt.y), drinking, beer)
}

/** The glass to drink from while nobody holds it, or a new one being brought. */
export function drawBeer(ink: Ink, view: View, drinking: Drinking, server: PlaceSettings['server']) {
  const { serving, raised } = drinking
  const { x, y } = beerPlace(view)
  const spot = view.at(x, y)
  if (serving === null) {
    if (raised === 0) drawStandingGlass(ink, spot, drinking)
  } else if (serving >= SERVED.cleared) drawService(ink, view, (at) => drawStandingGlass(ink, at, drinking), spot, server, serving)
}

/** Draws what somebody brings, or the empty glass they take away. */
type Paint = (spot: Spot, full: boolean) => void

/** An arm brings the full glass, puts it down and goes away again, with the empty one if it `takes` that. */
export function drawService(ink: Ink, view: View, paint: Paint, spot: Spot, { from, sleeve, skin }: PlaceSettings['server'], serving: number, takes = false) {
  const { ctx } = ink
  const behind = view.layer(MIDDLE_DEPTH)
  const start: Spot = from
    ? { x: behind.x + from.x * behind.scale, y: behind.y + from.y * behind.scale, scale: spot.scale * 0.35 }
    : { x: Math.max(view.width, spot.x) + 90 * spot.scale, y: spot.y, scale: spot.scale }
  const coming = serving < SERVED.there
  const near = smooth(coming ? (serving - SERVED.cleared) / (SERVED.there - SERVED.cleared) : (1 - serving) / (1 - SERVED.there))
  const hand: Spot = { x: mix(start.x, spot.x, near), y: mix(start.y, spot.y, near), scale: mix(start.scale, spot.scale, near) }
  const u = hand.scale
  const carries = coming || takes
  if (!coming) paint(spot, true)
  else if (takes) paint(spot, false)

  // The arm gets thinner towards where it comes from.
  const wrist = { x: hand.x + 62 * u, y: hand.y - 50 * u }
  const root = from ? { x: start.x, y: start.y } : { x: start.x + 60 * u, y: start.y - 30 * u }
  const long = Math.hypot(root.x - wrist.x, root.y - wrist.y) || 1
  const across = { x: -(root.y - wrist.y) / long, y: (root.x - wrist.x) / long }
  const [thick, thin] = [21 * u, (from ? 9 : 24) * start.scale]
  if (long > 12 * u) {
    ink.polygon(
      [
        { x: wrist.x + across.x * thick, y: wrist.y + across.y * thick },
        { x: root.x + across.x * thin, y: root.y + across.y * thin },
        { x: root.x - across.x * thin, y: root.y - across.y * thin },
        { x: wrist.x - across.x * thick, y: wrist.y - across.y * thick },
      ],
      sleeve,
      3.5,
    )
  }
  ink.shape(() => ctx.ellipse(hand.x + 48 * u, hand.y - 48 * u, 21 * u, 30 * u, 0, 0, 7), skin, 3.5)
  if (carries) paint(hand, coming)
  // Fingers around the front of the glass, or let go of it.
  const reach = carries ? 4 : 30 + 12 * clamp(1 - near, 0, 1)
  for (const y of [-68, -50, -32]) {
    const finger = [{ x: hand.x + 46 * u, y: hand.y + y * u }, { x: hand.x + reach * u, y: hand.y + (y + 2) * u }]
    ink.line(finger, 13 * u + 6.5 * ink.unit, INK)
    ink.line(finger, 13 * u, skin)
  }
}
