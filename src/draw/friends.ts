import type { Friend } from '../friends'
import { mix, type Point } from '../maths'
import { SERVED } from '../mouth/drinking'
import type { Grade, Rounds } from '../round'
import type { Server } from '../places/place'
import { SLOPPY } from '../verdict/verdict'
import { HOME_EDGE, type View } from '../view'
import { type Area, type Company, MIDDLE_DEPTH } from './backdrop'
import { drawService } from './beers'
import { Doll } from './doll'
import { drawStandingGlass } from './glass'
import { type Ink, INK } from './ink'
import { drawShotGlass, servingShots } from './shots'
import { placesOutside, type Seat, seatsAtTable } from './seats'

const smooth = (t: number) => t * t * (3 - 2 * t)
const lerp = (from: Point, to: Point, t: number): Point => ({ x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) })

/** Where the neck bends, in the units of the Portrait, and how wide arms are there. */
const NECK: Point = { x: 200, y: 300 }
const ARM = 50
const SLEEVE = 74
/** The size at which the hands and cigarettes are drawn as they are measured here. */
const USUAL = 0.42
/** Seconds between two pictures of the Friends. Like in a cartoon there are fewer than of the rest, which is much faster. */
const EVERY = 1 / 24
const FULL = { level: 1, foam: 0, ash: 0 }
const EMPTY = { ...FULL, level: 0 }

/** Somebody's head on the screen, for placing what they say. */
export interface Head {
  mouth: Point
  /** The top of it, and half its width. */
  top: number
  half: number
}

/** One Friend as they are in this frame. */
interface Figure {
  friend: Friend
  seat: Seat
  lean: number
  head: number
  /** How far the head is down, in the units of the Portrait. */
  drop: number
  /** How far the mouth is open, from 0 to 1. */
  open: number
  mouth: Point
}

/** Draws the Friends: behind the table with their arms on it, or on their feet Outside. */
export class FriendScene implements Company {
  private readonly view: View
  private readonly friends: Friend[]
  private readonly rounds: Rounds
  private readonly shot: string
  version = 0
  private figures: Figure[] = []
  /** Seconds until they move again, and whether that was put off in the last frame. */
  private untilNext = 0
  private skipped = false
  private time = 0
  private isOutside = false
  /** Seconds since the player came Outside and could see something there. */
  private since = 0

  /** `shot` is the colour of what is in the Shots there. */
  constructor(view: View, friends: Friend[], rounds: Rounds, shot: string) {
    this.view = view
    this.rounds = rounds
    this.shot = shot
    this.friends = friends
    // So that their pictures are ready in time.
    for (const { character } of friends) Doll.of(character)
  }

  /** `calm` is for people who asked for less motion: nobody sways or walks. */
  update(dt: number, outside: boolean, calm: boolean) {
    this.time += dt
    this.since = outside && this.isOutside ? this.since + dt : 0
    this.untilNext -= dt
    // On a slow phone at most every other frame.
    this.skipped = outside === this.isOutside && !this.skipped
    if (this.skipped || (this.untilNext > 0 && outside === this.isOutside)) return
    this.untilNext = EVERY
    this.version++
    this.isOutside = outside
    const seats = outside ? placesOutside(this.view, this.friends.length, this.since, calm) : seatsAtTable(this.view, this.friends.length)
    this.figures = this.friends.flatMap((friend, i) => (seats[i] ? [this.pose(friend, seats[i], this.time + i * 2.3, calm)] : []))
  }

  /** Where the head of a Friend is on the screen, or null while they are not there. */
  headOf(friend: Friend): Head | null {
    const figure = this.figures.find((one) => one.friend === friend)
    if (!figure) return null
    const { x, y, scale } = this.view.layer(this.depth)
    const { seat, mouth } = figure
    return { mouth: { x: x + mouth.x * scale, y: y + mouth.y * scale }, top: y + (seat.y - (seat.cut - 24) * seat.size) * scale, half: 92 * seat.size * scale }
  }

  get areas(): Area[] {
    const { x, y, scale } = this.view.layer(this.depth)
    return this.figures.map(({ seat }) => {
      const half = (seat.kind === 'side' ? 300 : 250) * seat.size
      const top = seat.y - (seat.cut + 25) * seat.size
      const bottom = seat.kind === 'far' ? HOME_EDGE + 48 : seat.kind === 'side' ? seat.y + 200 : seat.y + 14
      return { x: x + (seat.x - half) * scale, y: y + top * scale, width: 2 * half * scale, height: (bottom - top) * scale }
    })
  }

  /** Whoever stands, and whatever of those at the table is behind it. */
  drawBehind(ink: Ink) {
    this.inScene(ink, () => {
      for (const figure of this.figures) {
        this.drawPerson(ink, figure)
        if (this.isOutside) this.drawStandingArms(ink, figure)
      }
    })
  }

  /** Their arms and glasses on the table. */
  drawInFront(ink: Ink) {
    if (this.isOutside) return
    this.inScene(ink, () => {
      for (const figure of this.figures) this.drawArmsOnTable(ink, figure)
    })
  }

  /** Whoever brings them a new beer. */
  drawServices(ink: Ink, server: Server) {
    const { x, y, scale } = this.view.layer(1)
    const bringing = servingShots(this.rounds, SERVED)
    for (const { friend, seat } of this.figures) {
      if (bringing !== null) {
        const spot = shotPlace(seat)
        drawService(ink, this.view, (at) => drawShotGlass(ink, at, this.shot), { x: x + spot.x * scale, y: y + spot.y * scale, scale: spot.scale * scale }, server, bringing)
      }
      const { serving } = friend
      if (serving === null || serving < SERVED.cleared) continue
      const { glass } = seat
      drawService(ink, this.view, (spot, full) => drawStandingGlass(ink, spot, full ? FULL : EMPTY), { x: x + glass.x * scale, y: y + glass.y * scale, scale: glass.scale * scale }, server, serving, true)
    }
  }

  /** Heads once more, on top of an arm that comes from behind them with a beer. */
  drawHeads(ink: Ink) {
    this.inScene(ink, () => {
      for (const figure of this.figures) this.drawHead(ink, figure)
    })
  }

  private get depth() {
    return this.isOutside ? MIDDLE_DEPTH : 1
  }

  /** Draws in the units of the pictures. */
  private inScene(ink: Ink, draw: () => void) {
    const { x, y, scale } = this.view.layer(this.depth)
    const { unit } = ink
    ink.ctx.save()
    ink.ctx.translate(x, y)
    ink.ctx.scale(scale, scale)
    ink.unit = 0.9
    draw()
    ink.unit = unit
    ink.ctx.restore()
  }

  private pose(friend: Friend, seat: Seat, time: number, calm: boolean): Figure {
    const drunk = calm ? 0 : friend.body.alcohol / 2
    const t = calm ? 0 : time
    const open = friend.talking ? (calm ? 0.5 : Math.abs(Math.sin(time * 9) * Math.sin(time * 5.3 + 1))) : 0
    const up = Math.max(friend.glass, friend.shot > 0.7 ? friend.shot : 0)
    // Shudders at a bad Shot, and coughs at a worse one.
    const upset = friend.taste === 'near' ? Math.sin(t * 31) * 0.05 : 0
    const cough = friend.taste === 'far' || friend.taste === 'worst' ? Math.abs(Math.sin(t * (friend.taste === 'far' ? 5 : 8))) : 0
    const lean = seat.lean + Math.sin(t * 0.9) * 0.02 * drunk
    const head = seat.head + Math.sin(t * 1.1 + 1) * (0.012 + 0.035 * drunk) + seat.hand * (0.05 * drunk - 0.1 * up) + Math.sin(t * 9) * 0.02 * open + upset
    const drop = Math.sin(t * 1.7) * 1.5 - 4 * open + 3 * drunk - 5 * up + 16 * cough
    const { x, y } = friend.character.asFriend.mouth
    const [dx, dy] = [x - NECK.x, y - NECK.y]
    const mouth = placeOn(seat, lean, NECK.x + dx * Math.cos(head) - dy * Math.sin(head), NECK.y + drop + dx * Math.sin(head) + dy * Math.cos(head))
    return { friend, seat, lean, head, drop, open, mouth }
  }

  private drawPerson(ink: Ink, figure: Figure) {
    const { friend, seat, lean } = figure
    const { size } = seat
    const doll = Doll.of(friend.character)
    if (seat.kind === 'side') this.drawChair(ink, seat)
    if (seat.kind !== 'far') this.inPortrait(ink, figure, false, (mood, pixels) => doll.draw(ink.ctx, 'below', mood, pixels))
    if (seat.kind !== 'standing')
      for (const side of [-1, 1] as const) ink.limb([placeOn(seat, lean, 200 + side * 138, 392), elbowAt(friend, seat, side)], SLEEVE * size, friend.character.asFriend.sleeve)
    this.inPortrait(ink, figure, true, (mood, pixels) => doll.draw(ink.ctx, 'back', mood, pixels))
    this.inPortrait(ink, figure, false, (mood, pixels) => doll.draw(ink.ctx, 'body', mood, pixels))
    this.drawHead(ink, figure)
  }

  private drawHead(ink: Ink, figure: Figure) {
    const { character } = figure.friend
    this.inPortrait(ink, figure, true, (mood, pixels) => {
      Doll.of(character).draw(ink.ctx, 'head', mood, pixels)
      const { taste } = figure.friend
      if (taste && figure.open <= 0.12) this.drawTaste(ink, character.asFriend.mouth, taste, character.hands.skin)
      else if (figure.open > 0.12) this.drawOpenMouth(ink, character.asFriend.mouth, figure.open, character.hands.skin)
    })
  }

  /** Draws in the units of somebody's Portrait, `turned` with their head or not. `pixels` is how many screen pixels one takes. */
  private inPortrait({ ctx }: Ink, { friend, seat, lean, head, drop }: Figure, turned: boolean, draw: (mood: 'everyday' | 'drunk', pixels: number) => void) {
    ctx.save()
    ctx.translate(seat.x, seat.y)
    ctx.rotate(lean)
    ctx.scale(seat.size, seat.size)
    ctx.translate(-200, -seat.cut)
    if (turned) {
      ctx.translate(NECK.x, NECK.y + drop)
      ctx.rotate(head)
      ctx.translate(-NECK.x, -NECK.y)
    }
    const pixels = seat.size * this.view.layer(this.depth).scale * Math.min(2, window.devicePixelRatio)
    draw(friend.body.step >= SLOPPY ? 'drunk' : 'everyday', pixels)
    ctx.restore()
  }

  /** In the units of the Portrait, over the mouth that is there. */
  private drawOpenMouth({ ctx }: Ink, { x, y }: Point, open: number, skin: string) {
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.ellipse(x, y + 2, 52, 21, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#7c2a22'
    ctx.beginPath()
    ctx.ellipse(x, y + 4, 30 - open * 6, 5 + open * 19, 0, 0, 7)
    ctx.fill()
    ctx.lineWidth = 6
    ctx.strokeStyle = INK
    ctx.stroke()
  }

  /** How their Shot tasted, over the mouth that is there: a smile, bared teeth or a cough. */
  private drawTaste(ink: Ink, mouth: Point, taste: Grade, skin: string) {
    if (taste === 'far' || taste === 'worst') return this.drawOpenMouth(ink, mouth, taste === 'far' ? 0.55 : 0.95, skin)
    const { ctx } = ink
    const { x, y } = mouth
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.ellipse(x, y + 2, 52, 21, 0, 0, 7)
    ctx.fill()
    ctx.lineWidth = 6
    ctx.strokeStyle = INK
    ctx.beginPath()
    if (taste === 'perfect') {
      ctx.moveTo(x - 36, y - 6)
      ctx.quadraticCurveTo(x, y + 40, x + 36, y - 6)
      ctx.closePath()
      ctx.fillStyle = '#7c2a22'
    } else {
      ctx.roundRect(x - 34, y - 9, 68, 24, 9)
      ctx.fillStyle = '#fff8ea'
    }
    ctx.fill()
    ctx.stroke()
    if (taste === 'perfect') return
    ctx.lineWidth = 4
    ctx.beginPath()
    for (const dx of [-17, 0, 17]) {
      ctx.moveTo(x + dx, y - 9)
      ctx.lineTo(x + dx, y + 15)
    }
    ctx.stroke()
  }

  private drawChair(ink: Ink, { x, y, size }: Seat) {
    const half = 168 * size
    ink.shape(() => ink.ctx.roundRect(x - half, y - 60, 2 * half, 250, 16), '#6b4a2e')
  }

  /** The hand that rests on the table, maybe with a cigarette, and the one with the glass. */
  private drawArmsOnTable(ink: Ink, { friend, seat, mouth }: Figure) {
    const { ctx } = ink
    const { skin } = friend.character.hands
    const { hand, size, glass } = seat
    const thick = ARM * size
    const other = hand === 1 ? -1 : 1
    const up = smooth(friend.cigarette)
    const u = size / USUAL
    const palm = lerp(seat.rest, { x: mouth.x - hand * 25 * u, y: mouth.y + 13 }, up)
    ink.limb([elbowAt(friend, seat, other), palm], thick, skin)
    if (friend.lit) {
      const held = { x: palm.x + hand * 3, y: palm.y - 5 }
      const end = lerp(held, mouth, up)
      this.drawCigarette(ink, end, lerp({ x: palm.x + hand * 8, y: palm.y - 25 }, { x: held.x + hand * 5, y: held.y - 16 }, up), friend.cigarette, 1)
    }
    ink.shape(() => ctx.ellipse(palm.x, palm.y, thick * 0.74, thick * 0.56, 0, 0, 7), skin)
    for (const i of [0, 1, 2, 3]) {
      const x = palm.x + hand * (i * 5.4 - 5)
      const holds = friend.lit && i > 1
      ink.limb([{ x, y: palm.y - 1 }, { x: x + (holds ? hand * 1.5 : 0), y: palm.y + (holds ? -10 : 8) }], 5.6, skin)
    }

    if (this.rounds.glasses) this.drawShotStanding(ink, friend, seat)
    if (friend.shot > 0.03 && this.rounds.glasses) return this.drawArmWithShot(ink, friend, seat, mouth)
    const raised = smooth(friend.glass)
    const k = glass.scale
    const foot = lerp(glass, { x: mouth.x + hand * 32, y: mouth.y + 62 * k }, raised)
    const { serving } = friend
    // Nobody holds on to a glass that is taken away.
    const letsGo = serving !== null || (friend.level === 0 && raised < 0.05)
    const wrist = letsGo ? { x: glass.x - hand * 22, y: glass.y - 2 } : { x: foot.x + hand * 24 * k, y: foot.y - 40 * k }
    ink.limb([elbowAt(friend, seat, hand), wrist], thick, skin)
    if (letsGo) {
      ink.shape(() => ctx.ellipse(wrist.x, wrist.y, thick * 0.74, thick * 0.56, 0, 0, 7), skin)
      if (serving === null || serving < SERVED.cleared) drawStandingGlass(ink, { ...foot, scale: k }, { level: friend.level, foam: 0, ash: 0 })
      return
    }
    ink.inside({ x: foot.x, y: foot.y - 40 * k }, -hand * 0.62 * raised, () => {
      drawStandingGlass(ink, { x: 0, y: 40 * k, scale: k }, { level: friend.level, foam: 0, ash: 0 })
      for (const y of [-19, -6, 7]) ink.limb([{ x: hand * 28 * k, y }, { x: hand * 4 * k, y: y + 1 }], 9, skin)
      ink.shape(() => ctx.ellipse(hand * 32 * k, -5, 11, 18, 0, 0, 7), skin)
    })
  }

  /** Their Shot on the table, unless it is in their hand. */
  private drawShotStanding(ink: Ink, friend: Friend, seat: Seat) {
    if (friend.shot <= 0.03) drawShotGlass(ink, shotPlace(seat), this.rounds.glasses === 'full' ? this.shot : null)
  }

  /** The hand leaves the beer and goes up with the Shot. */
  private drawArmWithShot(ink: Ink, friend: Friend, seat: Seat, mouth: Point) {
    const { ctx } = ink
    const { skin } = friend.character.hands
    const { hand, size, glass } = seat
    const thick = ARM * size
    const place = shotPlace(seat)
    const k = place.scale
    const up = smooth(friend.shot)
    // Held beside the face first, and at the mouth only once it is drunk.
    const near = smooth(Math.max(0, (friend.shot - 0.65) / 0.35))
    const held = lerp(place, { x: mouth.x + hand * mix(64, 20, near), y: mouth.y + mix(34, 26, near) }, up)
    if (friend.serving === null || friend.serving < SERVED.cleared) drawStandingGlass(ink, { ...glass }, { level: friend.level, foam: 0, ash: 0 })
    const palm = { x: held.x + hand * 20 * k, y: held.y - 20 * k }
    ink.limb([elbowAt(friend, seat, hand), palm], thick, skin)
    ink.inside({ x: held.x, y: held.y - 25 * k }, -hand * 1.1 * near, () => drawShotGlass(ink, { x: 0, y: 25 * k, scale: k }, this.rounds.glasses === 'full' && near < 0.8 ? this.shot : null))
    ink.shape(() => ctx.ellipse(palm.x, palm.y, 10, 15, 0, 0, 7), skin)
    for (const y of [-7, 3]) ink.limb([{ x: palm.x, y: palm.y + y }, { x: palm.x - hand * 22 * k, y: palm.y + y + 1 }], 7, skin)
  }

  /** One hand in a pocket, and the other with the cigarette. */
  private drawStandingArms(ink: Ink, { friend, seat, lean, mouth }: Figure) {
    const { character } = friend
    const { skin } = character.hands
    const { sleeve } = character.asFriend
    const { size, hand } = seat
    const on = (x: number, y: number) => placeOn(seat, lean, 200 + x, y)
    ink.limb([on(-hand * 172, 478), on(-hand * 112, 590)], ARM * size, skin)
    ink.limb([on(-hand * 138, 410), on(-hand * 172, 478)], SLEEVE * size, sleeve)
    const up = smooth(friend.cigarette)
    const u = size / USUAL
    const palm = lerp(on(hand * 178, 606), { x: mouth.x + hand * 22 * u, y: mouth.y + 14 * u }, up)
    const elbow = lerp(on(hand * 186, 500), on(hand * 200, 478), up)
    ink.limb([elbow, palm], ARM * size, skin)
    ink.limb([on(hand * 138, 410), elbow], SLEEVE * size, sleeve)
    if (friend.lit)
      this.drawCigarette(ink, lerp({ x: palm.x, y: palm.y + 2 * u }, mouth, up), lerp({ x: palm.x + hand * 9 * u, y: palm.y + 22 * u }, { x: mouth.x + hand * 17 * u, y: mouth.y - 4 * u }, up), friend.cigarette, u)
    ink.shape(() => ink.ctx.ellipse(palm.x, palm.y, 34 * size, 30 * size, 0, 0, 7), skin)
    for (const i of [-15, 0, 15]) ink.limb([{ x: palm.x + i * size, y: palm.y - 6 * size }, { x: palm.x + i * size, y: palm.y + 18 * size }], 12 * size, skin)
  }

  /** From the end in the mouth to the lit one, which glows once it is up. */
  private drawCigarette(ink: Ink, from: Point, lit: Point, up: number, u: number) {
    ink.limb([from, lit], 5 * u, '#fffdf4')
    ink.line([lit, { x: lit.x, y: lit.y - 0.5 }], 6.5 * u, up > 0.8 ? '#ff7a2a' : '#e0562a')
  }
}

/** A spot of the Portrait of whoever sits or stands there, in the units of the pictures. */
function placeOn(seat: Seat, lean: number, x: number, y: number): Point {
  const dx = (x - 200) * seat.size
  const dy = (y - seat.cut) * seat.size
  return { x: seat.x + dx * Math.cos(lean) - dy * Math.sin(lean), y: seat.y + dx * Math.sin(lean) + dy * Math.cos(lean) }
}

/** Where their Shot stands: between their hands. */
function shotPlace({ glass, rest }: Seat) {
  return { ...lerp(glass, rest, 0.52), y: Math.max(glass.y, rest.y) + 8, scale: glass.scale * 1.05 }
}

/** Elbows lie on the table, and move out as the hand comes up. */
function elbowAt({ glass, shot, cigarette }: Friend, seat: Seat, side: -1 | 1): Point {
  const up = side === seat.hand ? Math.max(glass, shot) : cigarette
  return { x: seat.x + side * (152 + up * 22) * seat.size, y: seat.y + (seat.kind === 'side' ? -34 : 6) - up * 4 }
}
