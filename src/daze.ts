import type { Body } from './body'
import { clamp, ease, mix } from './maths'
import { MOST_SWAY, type View } from './view'

/** How far the view leans at full strength, in units, and what part of that the table takes while Rolling. */
const LEAN = 38
const GENTLY = 0.42
/** How far apart double vision is at full strength, in units. */
const APART = 15

/** From 0 to 1 while `value` goes from `from` to `to`. */
const between = (value: number, from: number, to: number) => clamp((value - from) / (to - from), 0, 1)

/**
 * What drunkenness and the Craving do to the view. The table never moves under a finger, so that the
 * same movement always rolls the same cigarette.
 */
export class Daze {
  /** Each from 0 (not at all) to 1: warmer colours, and a Place that gets silly and full of cigarettes. */
  warmth = 0
  silliness = 0
  longing = 0
  /** Double vision: how clear the second picture is, and how far it is off, in units. */
  double = { strength: 0, x: 0, y: 0 }
  /** In seconds. Stands still for people who asked for less motion. */
  time = 0

  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  /** A steady lean, for looking around in a Place. */
  private readonly lean: number
  /** What part of the sway the table takes. */
  private share = 1

  constructor(lean = 0) {
    this.lean = lean
  }

  /** `rolling` says whether the player is Rolling, and `touching` whether a finger is on the table. */
  update({ alcohol, desperate }: Body, view: View, dt: number, rolling: boolean, touching: boolean) {
    const still = this.calm.matches
    if (!still) this.time += dt
    const t = this.time
    this.warmth = between(alcohol, 0.2, 4)
    this.silliness = between(alcohol, 2.3, 2.8)
    this.longing += ((desperate ? 1 : 0) - this.longing) * ease(1.2, dt)
    if (this.longing < 0.01 && !desperate) this.longing = 0
    this.double = {
      strength: between(alcohol, 1.3, 3.8),
      x: (0.75 + 0.25 * Math.sin(t * 0.83)) * APART * between(alcohol, 0.8, 4),
      y: Math.sin(t * 0.61) * 0.3 * APART * between(alcohol, 0.8, 4),
    }

    const strength = still ? 0 : between(alcohol, 0, 3.8) * LEAN
    const sway = (0.8 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.1)) * strength
    view.swayBehind = clamp(this.lean + sway, -MOST_SWAY, MOST_SWAY)
    if (touching) return
    this.share = mix(this.share, rolling ? GENTLY : 1, ease(2, dt))
    // Catches up after it stood still, instead of jumping.
    const target = clamp(this.lean + sway * this.share, -MOST_SWAY, MOST_SWAY)
    view.sway += (target - view.sway) * ease(4, dt)
    // Until it cannot be seen, so that a sober view comes to rest.
    if (!strength && Math.abs(target - view.sway) < 0.02) view.sway = target
  }
}
