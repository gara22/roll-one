import { clamp, mix } from '../maths'
import { type Drinking, SERVED } from '../mouth/drinking'
import type { OutsideSettings, PlaceSettings } from '../places/place'
import type { Spot, View } from '../view'
import { MIDDLE_DEPTH } from './backdrop'
import { drawStandingGlass } from './glass'
import { type Ink, INK } from './ink'

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Empty glasses in a row and how far apart they are, in table units. More of them would hide the Friends. */
const ROW = { length: 6 }
/** They are drawn smaller than they would be there, for the same reason. */
const SMALLER = 0.74
const EMPTY = { level: 0, foam: 0, ash: 0 }

/** Where on the table each empty glass stands: behind everything that Rolling needs. */
const emptyPlace = (view: View, i: number) =>
  (view.isWide ? WIDE_CLUSTER : CLUSTER)[Math.min(i, ROW.length - 1)]!

/** Mock-up: on a phone the player's glasses stand at their right elbow, the empty ones behind the full one. */
const ELBOW = { x: 364, y: 282 }
const CLUSTER = [0, 1, 2, 3, 4, 5].map((i) => ({ x: i % 2 ? 380 : 356, y: 206 - i * 28 }))
const WIDE_ELBOW = { x: 396, y: 282 }
const WIDE_CLUSTER = [0, 1, 2, 3, 4, 5].map((i) => ({ x: i % 2 ? 388 : 364, y: 206 - i * 27 }))
export const beerPlace = (view: View, _place: { x: number; y: number }) => (view.isWide ? WIDE_ELBOW : ELBOW)

/** The empty glasses at the back of the table. */
export function drawEmpties(ink: Ink, view: View, drinking: Drinking) {
  const places = Array.from({ length: Math.min(drinking.empties, ROW.length) }, (_, i) => emptyPlace(view, i))
  for (const { x, y } of places.sort((a, b) => a.y - b.y)) {
    const spot = view.at(x, y)
    drawStandingGlass(ink, { ...spot, scale: spot.scale * SMALLER }, EMPTY)
  }
}

/** The beer to drink from Outside, while nobody holds it. */
export function drawBeerOutside(ink: Ink, view: View, drinking: Drinking, { beer, beerAt }: OutsideSettings) {
  if (beer && drinking.raised === 0) drawStandingGlass(ink, view.at(beerAt.x, beerAt.y), drinking, beer)
}

/** The glass to drink from while nobody holds it, on its way to the empty ones, or a new one being brought. */
export function drawBeer(ink: Ink, view: View, drinking: Drinking, { beer, server }: Pick<PlaceSettings, 'beer' | 'server'>) {
  const { serving } = drinking
  if (serving !== null && serving < SERVED.cleared) {
    // The empty one goes to the others.
    const there = emptyPlace(view, drinking.empties)
    const t = smooth(serving / SERVED.cleared)
    const spot = view.at(mix(beer.x, there.x, t), mix(beer.y, there.y, t), Math.sin(t * Math.PI) * 30)
    drawStandingGlass(ink, { ...spot, scale: spot.scale * mix(1, SMALLER, t) }, EMPTY)
  } else if (serving !== null) drawService(ink, view, (spot) => drawStandingGlass(ink, spot, drinking), view.at(beer.x, beer.y), server, serving)
  else if (drinking.raised === 0) drawStandingGlass(ink, view.at(beer.x, beer.y), drinking)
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
