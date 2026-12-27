import { clamp, type Point } from './maths'

/** What is left of a cigarette that was put out before its end. */
export interface Stub {
  /** The part of it that had not burnt, from 0 to 1. */
  left: number
  paper: string
  /** Colour of the filter, or null without one. */
  filter: string | null
}

/** More than this does not fit, so the oldest ones disappear below. */
const MOST_STUBS = 16
const MOST_HEAPS = 24
/** Where ash can land on the table, so that it stays in sight. */
const LANDING = { left: 80, right: 320, top: 175, bottom: 335 }

/** What smoking leaves behind at a table: in the ashtray and next to it. */
export class Leavings {
  /** Slices of ash in the ashtray. */
  ash = 0
  readonly stubs: Stub[] = []
  /** Heaps of ash on the table, in table units, with the slices of ash in each. */
  readonly heaps: (Point & { ash: number })[] = []

  addStub(stub: Stub) {
    this.stubs.push(stub)
    if (this.stubs.length > MOST_STUBS) this.stubs.shift()
  }

  /** Ash falls on the table. Returns the spot where it lands. */
  spill(ash: number, near: Point): Point {
    const heap = { x: clamp(near.x, LANDING.left, LANDING.right), y: clamp(near.y, LANDING.top, LANDING.bottom), ash }
    this.heaps.push(heap)
    if (this.heaps.length > MOST_HEAPS) this.heaps.shift()
    return heap
  }
}
