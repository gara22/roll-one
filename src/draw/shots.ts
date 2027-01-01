import type { ShotLook } from '../places/place'
import type { HandLook } from '../character'
import { clamp, mix, type Point } from '../maths'
import { SERVED } from '../mouth/drinking'
import { PUT_DOWN, REACHES, type Rounds } from '../round'
import type { Spot, View } from '../view'
import { drawCrestGlass } from './crestGlass'
import { drawArm, drawWrist } from './hands'
import { INK, type Ink } from './ink'

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Height of the glass, and half its width at the bottom and at the rim, in table units. */
const TALL = 50
const BOTTOM = 15
const RIM = 22
/** What can be seen of a Shot in the glass: from where to where it reaches, as parts of the height. */
const FILLED = { from: 0.16, to: 0.86 }
/** Where the player's stands, in table units: to the left of their beer. */
const SPOT: { phone: Point; wide: Point } = { phone: { x: 290, y: 190 }, wide: { x: 318, y: 200 } }
/** The colours of the grades on the bar, from the worst outside to perfect in the middle. */
const ZONES = [
  { reach: 1, colour: '#c8402f' },
  { reach: REACHES.far, colour: '#ec8a32' },
  { reach: REACHES.near, colour: '#ffcf4a' },
  { reach: REACHES.perfect, colour: '#69b04f' },
]
/** Half the length of the bar and its height, in units. */
const BAR = { half: 150, height: 30 }

/** A small glass with a thick bottom, as they have it there. */
export function drawShotGlass(ink: Ink, spot: Spot, { colour, glass }: ShotLook, isFull: boolean) {
  if (glass === 'crest') return drawCrestGlass(ink, spot, isFull ? colour : null)
  const { x, y, scale: u } = spot
  const half = (up: number) => mix(BOTTOM, RIM, up) * u
  const box = (from: number, to: number) => [
    { x: x - half(to), y: y - to * TALL * u },
    { x: x + half(to), y: y - to * TALL * u },
    { x: x + half(from), y: y - from * TALL * u },
    { x: x - half(from), y: y - from * TALL * u },
  ]
  const outline = box(0, 1)
  ink.polygon(outline, 'rgba(205, 228, 235, 0.55)', 0)
  if (isFull) ink.polygon(box(FILLED.from, FILLED.to), colour, 0)
  ink.polygon([{ x: x - 13 * u, y: y - 42 * u }, { x: x - 8 * u, y: y - 42 * u }, { x: x - 7 * u, y: y - 10 * u }, { x: x - 10 * u, y: y - 10 * u }], 'rgba(255, 255, 255, 0.5)', 0)
  ink.polygon(outline, 'rgba(0, 0, 0, 0)', 3.2)
}

/** From 0 to 1 while the Shots are on their way, in the time that `drawService` needs to bring a beer. */
export const servingShots = ({ serving }: Rounds) =>
  serving === null ? null : serving < PUT_DOWN ? mix(SERVED.cleared, SERVED.there, serving / PUT_DOWN) : mix(SERVED.there, 1, (serving - PUT_DOWN) / (1 - PUT_DOWN))

/** Where the player's Shot stands on the screen. */
export function shotSpot(view: View): Spot {
  const { x, y } = view.isWide ? SPOT.wide : SPOT.phone
  return view.at(x, y)
}

/** The player's hand with their Shot: held up while aiming, emptied, and put down again. `raised` is how far it is up, from 0 to 1. */
export function drawHeldShot(ink: Ink, view: View, look: HandLook, { tipped, glasses }: Rounds, raised: number, shot: ShotLook) {
  const { width, height, closeUp: u } = view
  const from = shotSpot(view)
  const up = smooth(raised)
  const tip = smooth(tipped)
  // It goes to the mouth, which is just below the screen, and its bottom comes up.
  const foot: Spot = {
    x: mix(from.x, width / 2 + 8 * u, up),
    y: mix(from.y, height * mix(0.84, 1.03, tip), up),
    scale: mix(from.scale, mix(2.5, 3.6, tip) * u, up),
  }
  const s = foot.scale
  const middle = { x: foot.x, y: foot.y - (TALL / 2) * s }
  const turn = -tip * 0.5 * up
  const on = (x: number, y: number): Point => {
    const [dx, dy] = [x * s, (y + TALL / 2) * s]
    return { x: middle.x + dx * Math.cos(turn) - dy * Math.sin(turn), y: middle.y + dx * Math.sin(turn) + dy * Math.cos(turn) }
  }
  const finger = 11 * s
  const palm = on(30, -18)
  const arm = { palm, elbow: { x: Math.max(width / 2 + 190 * u, palm.x + 60 * u), y: height + 190 * u }, width: 44 * s }
  drawArm(ink, look, arm)
  ink.inside(middle, turn, () => drawShotGlass(ink, { x: 0, y: (TALL / 2) * s, scale: s }, shot, glasses === 'full' && tipped < 0.75))
  ink.shape(() => ink.ctx.ellipse(palm.x, palm.y, 13 * s, 19 * s, turn, 0, 7), look.skin)
  drawWrist(ink, look, arm)
  // Nobody covers the coat of arms.
  const tips = shot.glass === 'crest' ? 21 : 4
  for (const [i, y] of [-34, -22, -10].entries()) {
    ink.limb([on(30, y), on(tips - i * 2, y + 1)], finger, look.skin)
    ink.line([on(29, y), on(24, y)], finger - 1, look.skin)
  }
}

/** The bar with the marker that swings over it, and what to do above it. `hint` explains it, or is null for who knows it already. */
export function drawTiming(ink: Ink, view: View, { marker, phase }: Rounds, word: string, hint: string | null) {
  const { ctx } = ink
  const { width, height, closeUp } = view
  const u = Math.max(0.72, closeUp)
  const at = { x: width / 2, y: height * 0.56 }
  const [half, tall] = [BAR.half * u, BAR.height * u]
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(at.x - half, at.y - tall / 2, 2 * half, tall, tall / 2)
  ctx.clip()
  for (const { reach, colour } of ZONES) {
    ctx.fillStyle = colour
    ctx.fillRect(at.x - reach * half, at.y - tall / 2, 2 * reach * half, tall)
  }
  ctx.restore()
  ink.shape(() => ctx.roundRect(at.x - half, at.y - tall / 2, 2 * half, tall, tall / 2), 'rgba(0, 0, 0, 0)', 4)
  // So that the middle can be told without its colour.
  for (const side of [-1, 1]) {
    const x = at.x + side * REACHES.perfect * half
    ink.line([{ x, y: at.y - tall / 2 }, { x, y: at.y + tall / 2 }], 3 * u, INK)
  }
  const x = at.x + marker * half
  const big = phase === 'tipping' ? 1.25 : 1
  ink.limb([{ x, y: at.y - tall * 0.75 * big }, { x, y: at.y + tall * 0.75 * big }], 7 * u * big, '#fff8ea')
  const write = (text: string, y: number, font: string, edge: number, colour: string) => {
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.lineWidth = edge
    ctx.strokeStyle = INK
    ctx.strokeText(text, at.x, y)
    ctx.fillStyle = colour
    ctx.fillText(text, at.x, y)
  }
  if (phase === 'aiming') write(word, at.y - tall * 1.15, `${40 * u}px "Titan One", system-ui, sans-serif`, 9 * u, '#ffcf4a')
  const size = clamp(17 * u, 15, 24)
  if (hint) write(hint, at.y + tall + size, `700 ${size}px Nunito, system-ui, sans-serif`, 6, '#fff8ea')
}
