import { clamp, ease, type Point } from './maths'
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

/** Turns places on the table into places on the screen and back. All screen sizes are CSS pixels. */
export class View {
  width = 1
  height = 1
  private base = 1
  private camera: Camera = { ...LOOK.paper }

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    this.base = Math.min(width / 385, height / 530, 2)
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

  get centre(): Point {
    // A wide screen has less height, so the table moves down to leave the Place in sight.
    return { x: this.width / 2, y: this.height * (this.width > this.height ? 0.6 : 0.54) }
  }

  at(x: number, y: number, up = 0): Spot {
    const flat = project(x, y, up)
    const eye = project(this.camera.x, this.camera.y, 0)
    return {
      x: this.centre.x + (flat.x - eye.x) * this.unit,
      y: this.centre.y + (flat.y - eye.y) * this.unit,
      scale: flat.scale * this.unit,
    }
  }

  /** The place on the table under a place on the screen. */
  toTable(px: number, py: number): Point {
    const eye = project(this.camera.x, this.camera.y, 0)
    const x = (px - this.centre.x) / this.unit + eye.x
    // Beyond the back of the table there is no table to touch.
    const y = clamp((py - this.centre.y) / this.unit + eye.y, -0.6 * DISTANCE, DISTANCE)
    const near = (y * DISTANCE) / (SIN * DISTANCE + y * COS)
    return { x: MIDDLE.x + (x * (DISTANCE - near * COS)) / DISTANCE, y: MIDDLE.y + near }
  }
}

function project(x: number, y: number, up: number): Spot {
  const near = y - MIDDLE.y
  const scale = DISTANCE / (DISTANCE - near * COS - up * SIN)
  return { x: (x - MIDDLE.x) * scale, y: (near * SIN - up * COS) * scale, scale }
}
