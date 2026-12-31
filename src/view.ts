import { clamp, ease, mix, type Point } from './maths'
import type { Step } from './rolling/rolling'

/** A point on screen, with how many pixels one table unit takes there. */
export interface Spot extends Point {
  scale: number
}

// The player's eye: this far from the middle of the table, looking down at this angle.
const DISTANCE = 600
const TILT = 0.86
const SIN = Math.sin(TILT)
const COS = Math.cos(TILT)
const MIDDLE: Point = { x: 200, y: 260 }

/** How far the table drops out of sight when the head is all the way back, in screen heights. */
const TIP = 0.95
/** The widest and highest view the pictures of a Place can fill, in units. */
const WIDEST = 2600
const HIGHEST = 970
export const MOST_SWAY = 40
/** Pixels that a phone held upright should have above the table, and how far down the table may move for that. */
const ABOVE_TABLE = 252
const LOWEST = 0.62
/** The far edge of the table, in the units of the pictures. */
export const HOME_EDGE = -194

/** How a flat picture lies on the screen: where its middle goes and how many pixels a unit takes. */
export interface Placement extends Point {
  scale: number
}

interface Camera extends Point {
  zoom: number
}

/** Where the player looks in each step: a point on the table and how close they lean in. */
const LOOK: Record<Step, Camera> = {
  paper: { x: 200, y: 232, zoom: 0.96 },
  fill: { x: 200, y: 285, zoom: 1.02 },
  roll: { x: 200, y: 265, zoom: 0.96 },
  lick: { x: 200, y: 240, zoom: 0.96 },
  done: { x: 200, y: 240, zoom: 1.04 },
}
const ZOOMS = Object.values(LOOK).map((look) => look.zoom)
/** Pictures of a Place are drawn to line up with the table when the player looks here. */
const HOME = project(200, 240, 0)

/** Turns places on the table into places on the screen and back. All screen sizes are CSS pixels. */
export class View {
  width = 1
  height = 1
  /** How far the head is tipped back, from 0 (looking at the table) to 1 (at the ceiling or the sky). */
  tip = 0
  /**
   * How far the head sways aside, in units: what that does to the table, and to the Place behind it.
   * They differ because the table stands still under a finger. The pictures reach up to `MOST_SWAY`
   * either way.
   */
  sway = 0
  swayBehind = 0
  /** A shake of the head, in units, up to 9 each way. It uses the same spare room as `sway`. */
  jolt: Point = { x: 0, y: 0 }
  private base = 1
  private camera: Camera = { ...LOOK.paper }

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    this.base = Math.max(Math.min(width / 385, height / 530, 2), width / WIDEST, height / HIGHEST)
  }

  /** Leans towards what the step needs. Not called while a finger is down, so nothing slides away. */
  follow(step: Step, dt: number) {
    const target = LOOK[step]
    const amount = ease(7, dt)
    this.camera.x += (target.x - this.camera.x) * amount
    this.camera.y += (target.y - this.camera.y) * amount
    this.camera.zoom += (target.zoom - this.camera.zoom) * amount
  }

  /** Pixels per unit in the middle of the picture. */
  get unit() {
    return this.base * this.camera.zoom
  }

  /** Pixels per unit for what is right in front of the face, whatever the camera does. */
  get closeUp() {
    return Math.min(this.width / 390, this.height / 720)
  }

  /** How far the table has dropped because the head is tipped back, in pixels. */
  get tipped() {
    return this.tip * TIP * this.height
  }

  get isWide() {
    return this.width > this.height
  }

  get centre(): Point {
    // A wide screen has less height, so the table moves down to leave the Place in sight.
    if (this.isWide) return { x: this.width / 2, y: this.height * 0.6 }
    // On a short phone it does so to leave room for the Friends below the player's bubble.
    const roomy = Math.min(this.height * LOWEST, ABOVE_TABLE - HOME_EDGE * this.base)
    return { x: this.width / 2, y: Math.max(this.height * 0.54, roomy) }
  }

  /**
   * Where a picture of the Place goes. Things further away move less: `depth` is 1 for the table and
   * smaller behind it.
   */
  layer(depth: number): Placement {
    const eye = project(this.camera.x, this.camera.y, 0)
    const scale = this.base * mix(1, this.camera.zoom, depth)
    const sway = depth === 1 ? this.sway : this.swayBehind
    return {
      x: this.centre.x - (HOME.x + (eye.x - HOME.x + sway) * depth - this.jolt.x) * scale,
      y: this.centre.y - (HOME.y + (eye.y - HOME.y) * depth - this.jolt.y) * scale + this.tipped * depth,
      scale,
    }
  }

  /** The part of a picture that can come into sight, however the player looks, and its largest scale. */
  reach(depth: number) {
    const scales = [Math.min(...ZOOMS), Math.max(...ZOOMS)].map((zoom) => this.base * mix(1, zoom, depth))
    const smallest = scales[0]!
    const { x, y } = this.centre
    // The camera itself moves up to about 40 units between the steps.
    const side = x / smallest + MOST_SWAY * depth + 10
    return {
      left: -side,
      right: side,
      top: HOME.y - (y + TIP * depth * this.height) / smallest - 40,
      bottom: HOME.y + (this.height - y) / smallest + 40,
      scale: scales[1]!,
    }
  }

  at(x: number, y: number, up = 0): Spot {
    const flat = project(x, y, up)
    const table = this.layer(1)
    return { x: table.x + flat.x * table.scale, y: table.y + flat.y * table.scale, scale: flat.scale * table.scale }
  }

  /** The place on the table under a place on the screen. */
  toTable(px: number, py: number): Point {
    const table = this.layer(1)
    const x = (px - table.x) / table.scale
    // Beyond the back of the table there is no table to touch.
    const y = clamp((py - table.y) / table.scale, -0.6 * DISTANCE, DISTANCE)
    const near = (y * DISTANCE) / (SIN * DISTANCE + y * COS)
    return { x: MIDDLE.x + (x * (DISTANCE - near * COS)) / DISTANCE, y: MIDDLE.y + near }
  }
}

function project(x: number, y: number, up: number): Spot {
  const near = y - MIDDLE.y
  const scale = DISTANCE / (DISTANCE - near * COS - up * SIN)
  return { x: (x - MIDDLE.x) * scale, y: (near * SIN - up * COS) * scale, scale }
}
