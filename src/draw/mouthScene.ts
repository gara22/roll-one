import type { Character } from '../character'
import { type Cigarette, DRY, SLICES } from '../cigarette'
import { clamp, ease, mix, type Point } from '../maths'
import type { Mouth } from '../mouth/mouth'
import type { Smoking } from '../mouth/smoking'
import type { Vessel } from '../places/place'
import type { Supplies } from '../supplies'
import type { View } from '../view'
import { alongSpine, type CigarettePlacement, drawCigarette, LENGTH, traceCigarette } from './cigarette'
import { drawHeldGlass } from './glass'
import { drawFingers, drawOpenHand, drawThumb } from './hands'
import type { Ink } from './ink'

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Seconds that trying to light up in vain takes. */
const TRY = 0.9

/** A cigarette in the hand: where it is, the slice the fingers hold, and the size of the hand. */
interface Pose extends Required<Omit<CigarettePlacement, 'swing'>> {
  hold: number
  hand: number
}

function mixPose(from: Pose, to: Pose, t: number): Pose {
  return {
    at: { x: mix(from.at.x, to.at.x, t), y: mix(from.at.y, to.at.y, t) },
    scale: mix(from.scale, to.scale, t),
    angle: mix(from.angle, to.angle, t),
    stretch: mix(from.stretch, to.stretch, t),
    taper: [mix(from.taper[0], to.taper[0], t), mix(from.taper[1], to.taper[1], t)],
    sag: mix(from.sag, to.sag, t),
    hold: mix(from.hold, to.hold, t),
    hand: mix(from.hand, to.hand, t),
  }
}

/** Draws the finished cigarette and the beer: in the hands, at the mouth and on the way there. */
export class MouthScene {
  /** Where smoke comes out, on screen. */
  tip: Point | null = null
  leaks: Point[] = []

  private readonly ink: Ink
  private readonly view: View
  private readonly character: Character
  /** From 0, held up to be looked at, to 1, held low and out of the way. */
  private lowered = 0
  /** How far the free hand has come onto the table, from 0 to 1. */
  private drumming = 0
  /** How far both hands are up for a Party trick, from 0 to 1. Meanwhile whatever they held is out of sight. */
  tricking = 0
  /** Whether the other hand has a Shot, which needs the room in the middle. */
  toasting = false
  /** Seconds since the player tried to light up where that is not allowed. */
  private sinceTry = Infinity

  constructor(ink: Ink, view: View, character: Character) {
    this.ink = ink
    this.view = view
    this.character = character
  }

  /** The cigarette goes up, and back down unlit. */
  tryInVain() {
    this.sinceTry = 0
  }

  /** `place` is where the beer stands when nobody holds it. */
  drawGlass(mouth: Mouth, place: Point, time: number, vessel: Vessel) {
    const { drinking, smoking } = mouth
    if (drinking.raised === 0) return
    drawHeldGlass(this.ink, this.view, this.character.hands, this.view.at(place.x, place.y), drinking, smoking?.raised ?? 0, time, vessel)
  }

  /** `held` is where the player holds the finished cigarette up, in units from the middle, and `ashtray` where that is on the screen, if there is one. */
  drawCigarette(mouth: Mouth, cigarette: Cigarette, supplies: Supplies, held: Point, ashtray: Point | null, swing: number, time: number, dt: number) {
    const { ink, view, character } = this
    const { smoking } = mouth
    this.tip = null
    this.leaks = []
    const target = this.toasting || smoking || mouth.drinking.raised > 0 ? 1 : 0
    this.lowered += (target - this.lowered) * ease(6, dt)
    // The butt and the hand sink out of sight.
    const gone = Math.max(smoking?.over ? smoking.over * 420 * view.closeUp : 0, this.tricking * (view.height + 1))
    if (gone > view.height) return

    this.sinceTry += dt
    const trying = this.sinceTry < TRY ? Math.sin((this.sinceTry / TRY) * Math.PI) * 0.6 : 0
    const pose = this.pose(mouth, held, trying)
    if (smoking?.reach) this.reachOut(pose, smoking, cigarette, ashtray)
    pose.at.y += gone + (smoking ? Math.sin(time * 1.7) * 2 * view.closeUp : 0)
    const placement = { ...pose, swing }
    const spine = traceCigarette(cigarette, placement)
    const left = smoking?.left ?? SLICES
    // Fingers move back from the fire.
    const hold = alongSpine(spine, Math.min(pose.hold, left - 3))
    const hand = { side: -1 as const, tip: hold, size: pose.hand, floor: view.height }
    drawFingers(ink, character.hands, hand, 'grip')
    // A stub stays in the ashtray. Without one it falls to the ground.
    if (smoking?.isStub && !ashtray) placement.at = { x: pose.at.x, y: pose.at.y - gone + 2600 * view.closeUp * smoking.over! ** 2 }
    if (!smoking?.isStub || !ashtray) drawCigarette(ink, cigarette, placement, supplies, time, smoking ?? undefined)
    drawThumb(ink, character.hands, hand)

    if (!smoking || smoking.over !== null) return
    this.tip = alongSpine(spine, left)
    if (!smoking.leaking) return
    const holes = cigarette.wetness.flatMap((wet, i) => (wet < DRY ? [i] : []))
    for (const rip of cigarette.rips) holes.push(rip.at * SLICES)
    this.leaks = holes.filter((slice) => slice < left).map((slice) => alongSpine(spine, slice))
  }

  /** Moves the hand from where it rests towards the ashtray, or out to one side where there is none, and makes it tap or press there. */
  private reachOut(pose: Pose, { task, reach, atWork, left }: Smoking, cigarette: Cigarette, ashtray: Point | null) {
    const { width, height, closeUp: u } = this.view
    const there = { ...pose, angle: ashtray ? -2.35 : -2.6, hand: 66 * u }
    let target = ashtray ?? { x: width / 2 - 150 * u, y: height * 0.62 }
    if (task === 'putOut') {
      // Pressed down and turned to and fro, or held out and let go.
      const press = Math.min(1, atWork * 5)
      if (ashtray) there.angle += Math.sin(atWork * 19) * 0.16 * press
      target = { x: target.x + Math.sin(atWork * 19) * 3 * u * press, y: target.y + (press * 4 - 6) * u }
    } else {
      const knock = atWork > 0 ? Math.abs(Math.sin(Math.min(atWork, 0.5) * 2 * Math.PI * 2)) : 0
      there.angle -= knock * 0.13
      target = { x: target.x, y: target.y - 12 * u }
    }
    // The lit end goes to the target, so the other end depends on how the cigarette lies.
    const tip = alongSpine(traceCigarette(cigarette, { ...there, at: { x: 0, y: 0 } }), left)
    there.at = { x: target.x - tip.x, y: target.y - tip.y }
    Object.assign(pose, mixPose(pose, there, smooth(reach)))
  }

  /** With a full Craving, the hand that holds nothing drums on the table. `still` keeps its fingers down. */
  drawFreeHand({ body, drinking }: Mouth, time: number, dt: number, still: boolean) {
    const { ink, view, character } = this
    const { width, height, closeUp: u } = view
    const wanted = body.desperate && drinking.raised === 0 && !this.tricking ? 1 : 0
    this.drumming += (wanted - this.drumming) * ease(6, dt)
    if (this.drumming < 0.02) return
    const size = 62 * u
    // Above the sign that marks where to hold for beer.
    const y = height - Math.max(190 * u, 110 + 1.4 * size)
    const at = { x: width / 2 + Math.min(width / 2 - 84 * u, 270 * u), y: mix(height + 2 * size, y, this.drumming) }
    drawOpenHand(ink, character.hands, at, size, 1, height, still ? null : time)
  }

  /** Draw this on top of everything: the player's own cheeks, puffed up, and the strain in their eyes. */
  drawFace(mouth: Mouth) {
    const { ink, view } = this
    const { ctx } = ink
    const { width, height, closeUp: u } = view
    const { gas, sipping, gulp } = mouth.drinking
    const lungs = mouth.smoking?.lungs ?? 0
    const puffed = Math.max(lungs * 0.95, sipping > 0.2 ? 0.35 + 0.25 * Math.sin(gulp * 6.28) : 0, gas > 0.6 ? gas * 0.8 : 0)
    const red = lungs > 0.75 || gas > 0.8
    if (puffed > 0.05)
      for (const side of [-1, 1]) {
        const x = width / 2 + side * (Math.min(width / 2, 300 * u) + 30 * u)
        const size = puffed * 92 * u
        ink.shape(() => ctx.ellipse(x, height + 8 * u, size * 1.15, size * 1.2, 0, 0, 7), red ? '#e8795a' : this.character.hands.skin, 4.5)
        if (puffed > 0.3)
          ink.shape(() => ctx.ellipse(x - side * size * 0.45, height - size * 0.4, size * 0.24, size * 0.15, 0, 0, 7), 'rgba(255, 140, 130, 0.7)', 0)
      }
    const dark = mouth.strain - 0.5
    if (dark <= 0) return
    const [x, y] = [width / 2, height / 2]
    const edge = ctx.createRadialGradient(x, y, height * 0.22, x, y, Math.max(height * 0.75, width * 0.6))
    edge.addColorStop(0, 'rgba(110, 10, 20, 0)')
    edge.addColorStop(1, `rgba(110, 10, 20, ${dark * 1.3})`)
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, width, height)
  }

  /** `trying` is how far the cigarette is on its way to the mouth in vain, from 0 to 1. */
  private pose(mouth: Mouth, held: Point, trying: number): Pose {
    const { view } = this
    const { width, height, closeUp: u, unit, centre } = view
    const shown: Pose = {
      at: { x: centre.x + held.x * unit, y: centre.y + held.y * unit },
      scale: unit,
      angle: -0.14,
      stretch: unit,
      taper: [1, 1],
      sag: 1,
      hold: 11,
      hand: 105 * unit,
    }
    const low: Pose = {
      at: { x: width / 2 - 92 * u, y: height * 0.76 },
      scale: 0.75 * u,
      angle: -2.05,
      stretch: 0.48 * u,
      taper: [1, 1],
      sag: -0.6,
      hold: 15,
      hand: 74 * u,
    }
    const raised = smooth(Math.max(trying, mouth.smoking?.raised ?? 0))
    const beside = smooth(clamp(mouth.drinking.raised, 0, 1))
    const atMouth: Pose = {
      at: { x: width / 2 - (8 + beside * 105) * u, y: height + (16 + mouth.tip * 40) * u },
      scale: u,
      angle: -1.62 - beside * 0.12,
      stretch: (height * 0.38) / LENGTH,
      taper: [2.7, 0.9],
      sag: -0.4,
      hold: 16,
      hand: 100 * u,
    }
    return mixPose(mixPose(shown, low, this.lowered), atMouth, raised)
  }
}
