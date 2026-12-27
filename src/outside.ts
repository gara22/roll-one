import { between } from './maths'
import type { OutsideSettings, Sight, Vehicle } from './places/place'

export type OutsideEvent = 'vehicle' | 'companyExhales'

/** Seconds between two vehicles, and before the first one. */
const TRAFFIC = { first: 1.6, pause: [3, 9] as const }
/** How far out of sight vehicles appear and disappear, in units. That hides anything up to 840 long. */
const BEYOND = 420
/** Seconds between two inhales of whoever else smokes there, and how long one takes. */
const INHALES = { pause: [4, 8] as const, for: 1.5 }
/** Seconds before they say something for the first time, between two lines, and how long a line stays. */
const TALK = { first: 2.6, pause: [11, 18] as const, for: 3.4 }

/** What goes on Outside by itself: who drives past, and what whoever else smokes there does. */
export class Outdoors {
  /** What drives past now and where its middle is, in the units of the pictures. */
  passing: { vehicle: Vehicle; x: number } | null = null
  private readonly settings: OutsideSettings
  private readonly emit: (event: OutsideEvent) => void
  private untilVehicle = TRAFFIC.first
  private vehicles = 0
  /** Runs down to 0, when they inhale, and on to when they are done with it. */
  private untilInhale = between(1, 3)
  /** Runs down to 0, when they start to talk, and on to when they are done with it. */
  private untilLine = TALK.first
  private said = 0

  constructor(settings: OutsideSettings, emit: (event: OutsideEvent) => void) {
    this.settings = settings
    this.emit = emit
  }

  /** `halfWidth` is how far the player can see to either side, in units. */
  tick(dt: number, halfWidth: number) {
    this.drive(dt, halfWidth + BEYOND)
    if (!this.settings.company) return
    this.untilInhale -= dt
    if (this.untilInhale < -INHALES.for) {
      this.untilInhale = between(...INHALES.pause)
      this.emit('companyExhales')
    }
    this.untilLine -= dt
    if (this.untilLine < -TALK.for) {
      this.untilLine = between(...TALK.pause)
      this.said++
    }
  }

  /** What whoever else smokes there says now, or null. */
  get line() {
    const lines = this.settings.company?.lines
    return lines && this.untilLine < 0 ? lines[this.said % lines.length]! : null
  }

  /** Everything that comes and goes, where it is now. */
  get figures(): Sight[] {
    const { company } = this.settings
    const figures: Sight[] = []
    if (this.passing) figures.push({ ...this.passing.vehicle, x: this.passing.x })
    if (company) figures.push(this.untilInhale < 0 ? { ...company, picture: company.inhaling } : company)
    return figures
  }

  private drive(dt: number, end: number) {
    const { traffic } = this.settings
    if (this.passing) {
      const { vehicle } = this.passing
      this.passing.x += (vehicle.towards === 'right' ? 1 : -1) * vehicle.speed * dt
      if (Math.abs(this.passing.x) > end) this.passing = null
      return
    }
    if (!traffic.length) return
    this.untilVehicle -= dt
    if (this.untilVehicle > 0) return
    this.untilVehicle = between(...TRAFFIC.pause)
    const vehicle = traffic[this.vehicles++ % traffic.length]!
    this.passing = { vehicle, x: vehicle.towards === 'right' ? -end : end }
    this.emit('vehicle')
  }
}
