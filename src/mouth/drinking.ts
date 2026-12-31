import { clamp, ease } from '../maths'

export type DrinkingEvent = 'gulp' | 'empty' | 'burp' | 'hiccup' | 'bubbles' | 'beerGone' | 'beerCame'

const RAISE_SPEED = 2.7
/** Part of a glass drunk per second. */
const DRINK_SPEED = 0.115
/** A big burp comes after about 4 seconds. */
const GAS_SPEED = 0.24
/** Gas that gives a hiccup when the glass goes down. */
const HICCUP = 0.45
/** Seconds until a new beer has been brought. */
export const SERVICE = 2.1
/** When in that time, from 0 to 1, the empty glass is out of the way and the full one stands on the table. */
export const SERVED = { cleared: 0.3, there: 0.72 }

/** Drinking beer after beer, each one ordered when the last is empty. Knows nothing about the screen or about smoking. */
export class Drinking {
  /** Where the glass is, from 0 (on the table) to 1 (at the mouth). */
  raised = 0
  /** How hard the player drinks right now, from 0 to 1. */
  sipping = 0
  /** Beer left in the glass, from 1 to 0. */
  level = 1
  /** From 0 to 1, when it comes out as a big burp. */
  gas = 0
  /** Foam on top, from 0 (the usual) to 1.5 (all over the place). */
  foam = 0
  /** Slices of ash in it. */
  ash = 0
  /** How far the current gulp is, from 0 to 1. */
  gulp = 0
  /** Beer drunk since the last tick, in glasses. Spilling does not count. */
  drunk = 0
  /** Glasses emptied so far. */
  beers = 0
  /** How far along a new beer is, from 0 (just ordered) to 1, or null when none is on its way. */
  serving: number | null = null
  /** Set after a big burp and when the glass is empty, until the player lets go. */
  mustLetGo = false

  private readonly emit: (event: DrinkingEvent) => void
  private bubbling = false

  constructor(emit: (event: DrinkingEvent) => void) {
    this.emit = emit
  }

  /** Whether the glass is close enough to breathe or cough into. */
  get atMouth() {
    return this.raised > 0.7
  }

  /** Whether another beer can be ordered: the glass is empty and back on the table. */
  get canOrder() {
    return this.level === 0 && this.raised === 0 && this.serving === null
  }

  /** Empty glasses at the back of the table. The last one stays in its place until the next beer comes. */
  get empties() {
    return this.level === 0 ? this.beers - 1 : this.beers
  }

  order() {
    if (!this.canOrder) return
    this.serving = 0
    this.emit('beerGone')
  }

  /** Has a new beer on the table at once, if one is on its way. */
  finishServing() {
    if (this.serving !== null) this.serve(SERVICE)
  }

  tick(dt: number, held: boolean) {
    this.drunk = 0
    if (!held) this.mustLetGo = false
    // An empty glass stays on the table.
    const wants = held && !this.mustLetGo && this.serving === null && this.level > 0
    this.raised += clamp((wants ? 1 : 0) - this.raised, -dt * RAISE_SPEED, dt * RAISE_SPEED)
    this.sipping += ((wants && this.raised > 0.86 ? 1 : 0) - this.sipping) * ease(7, dt)
    if (this.sipping > 0.05) this.drink(dt)
    else if (this.raised < 0.35) this.settle(dt)
    this.foam = Math.max(0, this.foam - dt * (this.foam > 0.6 ? 0.1 : 0.05))
    if (!this.atMouth) this.bubbling = false
    this.serve(dt)
  }

  /** Smoke breathed out into the glass, in lungs. */
  blowInto(breath: number) {
    if (this.level <= 0) return
    this.foam = Math.min(1.5, this.foam + breath * 1.8)
    if (this.foam > 0.3) this.lose(breath * 0.12)
    if (!this.bubbling) this.emit('bubbles')
    this.bubbling = true
  }

  /** A cough into the glass. Returns whether there was beer to splash. */
  splash() {
    if (this.level <= 0) return false
    this.lose(0.2)
    this.foam = 1
    return true
  }

  private drink(dt: number) {
    this.drunk = Math.min(this.level, dt * this.sipping * DRINK_SPEED)
    this.lose(this.drunk)
    this.gas += dt * this.sipping * GAS_SPEED
    this.gulp += dt * (1.2 + this.sipping * 1.6)
    if (this.gulp > 1) {
      this.gulp = 0
      this.emit('gulp')
    }
    if (this.gas < 1) return
    this.gas = 0
    this.mustLetGo = true
    this.emit('burp')
  }

  private settle(dt: number) {
    if (this.gas > HICCUP) {
      this.gas = 0
      this.emit('hiccup')
    }
    this.gas = Math.max(0, this.gas - dt * 0.5)
  }

  private lose(amount: number) {
    const before = this.level
    this.level = Math.max(0, before - amount)
    if (before === 0 || this.level > 0) return
    this.beers++
    this.mustLetGo = true
    this.emit('empty')
  }

  private serve(dt: number) {
    if (this.serving === null) return
    const before = this.serving
    this.serving += dt / SERVICE
    if (before < SERVED.cleared && this.serving >= SERVED.cleared) {
      this.level = 1
      this.foam = this.ash = 0
    }
    if (before < SERVED.there && this.serving >= SERVED.there) this.emit('beerCame')
    if (this.serving >= 1) this.serving = null
  }
}
