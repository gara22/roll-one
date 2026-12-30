import { clamp } from './maths'

/** Something of their own that a Character does when drunk. `goggles`: both hands around the eyes, upside down. */
export type Trick = 'goggles'

/** The beer that brings on the first one, and every beer after it does too. */
const FROM_BEER = 3
/** Seconds that the hands need to come up, stay there, and need to go down. */
const RAISING = 0.45
const STAYING = 2
const LOWERING = 0.3

/** The Party trick of a Character, while they do it. Knows nothing about the screen. */
export class PartyTrick {
  readonly trick: Trick | null
  /** How far the hands are up, from 0 to 1. */
  raised = 0
  /** Seconds until they go down again. */
  private left = 0

  constructor(trick: Trick | null) {
    this.trick = trick
  }

  /** A new beer has come after `emptied` others. */
  toast(emptied: number) {
    if (this.trick && emptied + 1 >= FROM_BEER) this.left = RAISING + STAYING
  }

  /** The hands are gone at once, because the player is somewhere else. */
  stop() {
    this.left = this.raised = 0
  }

  /** `needsHands` says whether the player wants to do something else with them. */
  tick(dt: number, needsHands: boolean) {
    this.left = needsHands ? 0 : Math.max(0, this.left - dt)
    this.raised = clamp(this.raised + (this.left > 0 ? dt / RAISING : -dt / LOWERING), 0, 1)
  }
}
