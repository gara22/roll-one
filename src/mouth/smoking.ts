import { type Cigarette, average, DRY, FILTER_END, SLICES } from '../cigarette'
import { between, clamp, ease } from '../maths'

export type SmokingEvent = 'lightUp' | 'exhale' | 'cough' | 'spit' | 'ashFalls' | 'smoked' | 'burntFingers'

/** How much of the way to the mouth the hand travels per second. */
const RAISE_SPEED = 3.4
/** Lungs filled per second. Full lungs mean a coughing fit, so about 3 seconds is the limit. */
const FILL_SPEED = 0.36
/** Slices burnt per second of inhaling. */
const BURN_SPEED = 3.1
const EXHALE_SPEED = 0.5
/** Slices of ash that hold before they drop. */
const MOST_ASH = 6
const MOST_CRUMBS = 14
/** Open slices of seam that leak as much as a cigarette can. */
const WIDE_OPEN = 9
/** Strands per slice of a cigarette that burns at the usual speed. */
const USUAL_TOBACCO = 2.2

/**
 * Smoking one cigarette. How it was rolled decides how it burns, but none is ever impossible to
 * smoke. Knows nothing about the screen or about drinking.
 */
export class Smoking {
  readonly cigarette: Cigarette
  /** Where the hand is, from 0 (at rest) to 1 (at the mouth). */
  raised = 0
  /** How hard the player inhales right now, from 0 to 1. */
  inhaling = 0
  /** From 0 (empty) to 1 (coughing). */
  lungs = 0
  /** Slices that have not burnt yet, counted from the mouth end. */
  left = SLICES
  /** Slices of ash hanging on the end. */
  ash = 0
  /** How brightly the end glows, from 0 to 1. */
  glow = 0
  /** Smoke let out through the mouth since the last tick, in lungs. */
  breath = 0
  /** Smoke that got into the lungs since the last tick, in lungs. */
  inhaled = 0
  /** Smoke escaping through holes in the paper, from 0 to 1. */
  leaking = 0
  /** Strands of tobacco stuck around the mouth. */
  crumbs = 0
  /** Seconds since it was smoked to the end, or null while there is some left. */
  over: number | null = null
  /** Whether it burns. A cigarette that was put out is lit again by the next inhale. */
  lit = true
  /** Set after a coughing fit, until the player lets go. */
  mustLetGo = false

  private readonly emit: (event: SmokingEvent) => void
  /** Whether a filter keeps the tobacco out of the mouth and the fire off the fingers. */
  private readonly filtered: boolean
  /** The slice where it is over. */
  private readonly end: number
  private exhaling = false

  constructor(cigarette: Cigarette, emit: (event: SmokingEvent) => void) {
    this.cigarette = cigarette
    this.emit = emit
    const { filter } = cigarette
    this.filtered = filter !== null && filter.at < FILTER_END
    this.end = this.filtered ? 8 : 4
  }

  tick(dt: number, held: boolean) {
    if (!held) this.mustLetGo = false
    const wants = held && !this.mustLetGo && this.over === null
    this.raised += clamp((wants ? 1 : 0) - this.raised, -dt * RAISE_SPEED, dt * RAISE_SPEED)
    this.inhaling += ((wants && this.raised > 0.86 ? 1 : 0) - this.inhaling) * ease(7, dt)
    if (wants && !this.lit && this.raised === 1) {
      this.lit = true
      this.emit('lightUp')
    }
    this.breath = 0
    this.inhaled = 0
    this.leaking = 0

    const damp = this.dampness()
    const flicker = damp > 0.3 ? between(0.4, 1.2) : 1
    const bright = this.over === null && this.lit ? this.inhaling * (1 - damp * 0.72) * flicker + 0.16 * (1 - damp * 0.6) : 0
    this.glow += (bright - this.glow) * ease(9, dt)

    if (this.over !== null) this.over += dt
    if (this.over === null && !this.mustLetGo && this.inhaling > 0.05) this.inhale(dt, damp)
    else if (this.lungs > 0 && this.raised < 0.8) this.exhale(dt)
    if (this.raised > 0.8 || this.lungs <= 0) this.exhaling = false
  }

  /** Puts it out, to be smoked on later. */
  putOut() {
    if (this.ash > 0) this.dropAsh()
    this.lit = false
  }

  /** Lets everything out at once, for when something else forces it out. Returns how much it was. */
  empty() {
    const smoke = this.lungs
    this.lungs = 0
    this.spit()
    return smoke
  }

  private inhale(dt: number, damp: number) {
    this.leaking = this.holes() * this.inhaling
    this.inhaled = dt * this.inhaling * FILL_SPEED * (1 - damp * 0.55) * (1 - this.leaking * 0.38)
    this.lungs += this.inhaled
    const burnt = (dt * this.inhaling * BURN_SPEED * (1 - damp * 0.5)) / this.fatness()
    this.left -= burnt
    this.ash += burnt
    if (this.ash > MOST_ASH) this.dropAsh()
    if (!this.filtered && this.crumbs < MOST_CRUMBS && Math.random() < dt * 2.6 * this.inhaling) this.crumbs++
    if (this.lungs >= 1) {
      this.mustLetGo = true
      this.dropAsh()
      this.emit('cough')
      this.empty()
    }
    if (this.left <= this.end) {
      this.left = this.end
      this.over = 0
      this.mustLetGo = true
      this.emit(this.filtered ? 'smoked' : 'burntFingers')
    }
  }

  private exhale(dt: number) {
    if (!this.exhaling) {
      this.exhaling = true
      this.emit('exhale')
      this.spit()
    }
    this.breath = Math.min(this.lungs, dt * EXHALE_SPEED)
    this.lungs -= this.breath
  }

  private spit() {
    if (this.crumbs) this.emit('spit')
    this.crumbs = 0
  }

  private dropAsh() {
    this.ash = 0
    this.emit('ashFalls')
  }

  /** The slices around the burning end. */
  private burning(list: number[]) {
    const at = Math.floor(this.left)
    return average(list.slice(Math.max(0, at - 3), at + 1))
  }

  /** From 0 (dry enough) to 1 (soaked), where it burns now. */
  private dampness() {
    return clamp((this.burning(this.cigarette.wetness) - 1.6) / 0.9, 0, 1)
  }

  /** How much there is to burn here: thin parts go quickly, fat ones slowly. */
  private fatness() {
    const { tobacco } = this.cigarette
    const mean = average(tobacco)
    const lump = mean > 0 ? this.burning(tobacco) / mean : 1
    return clamp(lump * clamp(Math.sqrt(mean / USUAL_TOBACCO), 0.6, 1.5), 0.35, 2.2)
  }

  /** How badly the unburnt part leaks, from 0 to 1. */
  private holes() {
    const { wetness, rips } = this.cigarette
    const open = wetness.filter((wet, i) => wet < DRY && i < this.left).length
    const ripped = rips.filter((rip) => rip.at * SLICES < this.left).length
    return clamp(open / WIDE_OPEN + ripped * 0.3, 0, 1)
  }
}
