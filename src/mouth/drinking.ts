import { clamp, ease } from '../maths'

export type DrinkingEvent = 'gulp' | 'emptyGulp' | 'empty' | 'burp' | 'hiccup' | 'bubbles' | 'beerGone' | 'beerCame'

const RAISE_SPEED = 2.7
/** Part of a glass drunk per second. */
const DRINK_SPEED = 0.115
/** A big burp comes after about 4 seconds. */
const GAS_SPEED = 0.24
/** Gas that gives a hiccup when the glass goes down. */
const HICCUP = 0.45
/** Seconds it takes to swap an empty glass, and when in that time the full one appears. */
const SWAP = { length: 1.3, full: 0.6 }

/** Drinking beer after beer. Knows nothing about the screen or about smoking. */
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
  /** How far the current gulp is, from 0 to 1. */
  gulp = 0
  /** How far the glass is off the table while it is swapped, from 0 to 1. */
  away = 0
  /** Set after a big burp, until the player lets go. */
  mustLetGo = false

  private readonly emit: (event: DrinkingEvent) => void
  /** Seconds since the empty glass began to leave, or null. */
  private swapping: number | null = null
  private bubbling = false

  constructor(emit: (event: DrinkingEvent) => void) {
    this.emit = emit
  }

  /** Whether the glass is close enough to breathe or cough into. */
  get atMouth() {
    return this.raised > 0.7
  }

  tick(dt: number, held: boolean) {
    if (!held) this.mustLetGo = false
    const wants = held && !this.mustLetGo && this.swapping === null
    this.raised += clamp((wants ? 1 : 0) - this.raised, -dt * RAISE_SPEED, dt * RAISE_SPEED)
    this.sipping += ((wants && this.raised > 0.86 ? 1 : 0) - this.sipping) * ease(7, dt)
    if (this.sipping > 0.05) this.drink(dt)
    else if (this.raised < 0.35) this.settle(dt)
    this.foam = Math.max(0, this.foam - dt * (this.foam > 0.6 ? 0.1 : 0.05))
    if (!this.atMouth) this.bubbling = false
    this.replaceWhenEmpty(dt, held)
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
    this.lose(dt * this.sipping * DRINK_SPEED)
    this.gas += dt * this.sipping * GAS_SPEED
    this.gulp += dt * (1.2 + this.sipping * 1.6)
    if (this.gulp > 1) {
      this.gulp = 0
      this.emit(this.level > 0 ? 'gulp' : 'emptyGulp')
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
    if (before > 0 && this.level === 0) this.emit('empty')
  }

  /**
   * A stand-in until beers are ordered with "Még egyet!" (#22): once an empty glass is put down, it
   * slides away and a full one slides in.
   */
  private replaceWhenEmpty(dt: number, held: boolean) {
    if (this.swapping === null) {
      if (this.level > 0 || this.raised > 0 || held) return
      this.swapping = 0
      this.emit('beerGone')
    }
    const wasEmpty = this.swapping < SWAP.full
    this.swapping += dt
    if (wasEmpty && this.swapping >= SWAP.full) {
      this.level = 1
      this.foam = 0
      this.emit('beerCame')
    }
    this.away = clamp(
      this.swapping < SWAP.full ? this.swapping / SWAP.full : (SWAP.length - this.swapping) / (SWAP.length - SWAP.full),
      0,
      1,
    )
    if (this.swapping >= SWAP.length) this.swapping = null
  }
}
