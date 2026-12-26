import { clamp, mix } from './maths'

/** Beers after which nobody gets any drunker. */
export const MOST_DRUNK = 4
/** Seconds in which one beer wears off. */
const WEARS_OFF = 120
/** Seconds after the last sip before it starts to, so that beers drunk one after the other add up. */
const SETTLES = 30
/** Seconds in which the Craving fills up when sober, and when as drunk as possible. */
const FILLS = { sober: 360, drunk: 90 }
/** Lungs full of smoke in one well rolled cigarette, which takes away a full Craving. */
const SATISFYING = 4.1
/** Seconds after an inhale before the Craving rises again. */
const SOOTHES = 8
/** Once the Craving is full, the Character stays desperate until it has gone down to this. */
const RELIEVED = 0.75

/** What beer and cigarettes do to the Character. It changes what is seen and said, and blocks nothing. */
export class Body {
  /** Beers that have not worn off yet, from 0 to `MOST_DRUNK`. */
  alcohol = 0
  /** How badly the Character wants a cigarette, from 0 to 1. */
  craving = 0
  /** Set from the moment the Craving is full until it has been smoked down. */
  desperate = false
  private sinceSip = 0
  private sinceSmoke = Infinity

  /** The step of drunkenness: 0 is sober, 4 is full strength. */
  get step() {
    return Math.round(this.alcohol)
  }

  tick(dt: number) {
    this.sinceSip += dt
    if (this.sinceSip > SETTLES) this.alcohol = Math.max(0, this.alcohol - dt / WEARS_OFF)
    this.sinceSmoke += dt
    if (this.sinceSmoke < SOOTHES) return
    const rate = mix(1 / FILLS.sober, 1 / FILLS.drunk, this.alcohol / MOST_DRUNK)
    this.craving = Math.min(1, this.craving + dt * rate)
    if (this.craving === 1) this.desperate = true
  }

  /** `beer` is part of a glass. */
  drink(beer: number) {
    if (!beer) return
    this.sinceSip = 0
    this.alcohol = Math.min(MOST_DRUNK, this.alcohol + beer)
  }

  /** `smoke` is in lungs, so a cigarette that leaks or barely burns satisfies less. */
  inhale(smoke: number) {
    if (!smoke) return
    this.sinceSmoke = 0
    this.craving = clamp(this.craving - smoke / SATISFYING, 0, 1)
    if (this.craving < RELIEVED) this.desperate = false
  }
}
