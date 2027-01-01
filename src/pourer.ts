import { between } from './maths'

/** What happens with a Pourer: they come with an offer, get an answer, and go again. */
export type PourerEvent = 'offers' | 'accepted' | 'refused'
/** How they look at the player. */
export type Mood = 'friendly' | 'offended' | 'pushy' | 'delighted'
export const MOODS: Mood[] = ['friendly', 'offended', 'pushy', 'delighted']

/** Seconds until the first offer, until the next one after a yes, and after a no. */
const FIRST = [40, 50] as const
const CONTENT = [60, 90] as const
const OFFENDED = [26, 34] as const
/** Seconds that they wait for an answer. Silence is a yes. */
export const WAITS = 8
/** Seconds that they stay after the answer. */
export const STAYS = { accepted: 2.2, refused: 4.4 }
/** In how many steps they get pushier. With the last one there is no saying no. */
export const MOST_INSISTENT = 3
/** The step at which saying no gets harder. */
export const TRICKY = 2

/** Somebody who offers Rounds without being asked, and gets pushier with every no. Knows nothing about the screen. */
export class Pourer {
  /** How often in a row the player said no, up to `MOST_INSISTENT`. */
  insistence = 0
  /** How often they came so far. */
  visits = 0
  /** Whether they wait for an answer now, or what the answer was while they are still there, or null while they are away. */
  state: 'offering' | 'accepted' | 'refused' | null = null
  /** Seconds since that began. */
  since = 0
  private untilNext = between(...FIRST)
  private readonly emit: (event: PourerEvent) => void

  constructor(emit: (event: PourerEvent) => void) {
    this.emit = emit
  }

  get isOffering() {
    return this.state === 'offering'
  }

  get canRefuse() {
    return this.insistence < MOST_INSISTENT
  }

  get mood(): Mood {
    if (this.state === 'accepted') return 'delighted'
    if (this.state === 'refused') return 'offended'
    return this.insistence === 0 ? 'friendly' : this.insistence === 1 ? 'offended' : 'pushy'
  }

  /** `free` says whether the player has time for them now. They wait out of sight until then. */
  tick(dt: number, free: boolean) {
    this.since += dt
    if (this.state === null) {
      this.untilNext -= dt
      if (this.untilNext > 0 || !free) return
      this.visits++
      this.enter('offering')
      this.emit('offers')
    } else if (this.state === 'offering') {
      if (this.since >= WAITS) this.accept()
    } else if (this.since >= STAYS[this.state]) this.enter(null)
  }

  accept() {
    if (!this.isOffering) return
    this.insistence = 0
    this.untilNext = between(...CONTENT)
    this.enter('accepted')
    this.emit('accepted')
  }

  refuse() {
    if (!this.isOffering || !this.canRefuse) return
    this.insistence++
    this.untilNext = between(...OFFENDED)
    this.enter('refused')
    this.emit('refused')
  }

  /** They go at once, because the player does something else. An offer without an answer comes back later. */
  leave() {
    if (this.state !== null) this.enter(null)
  }

  private enter(state: Pourer['state']) {
    this.state = state
    this.since = 0
  }
}
