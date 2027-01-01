import { MOST_DRUNK } from './body'
import { mix } from './maths'

/** How well a Shot went down, from best to worst. */
export type Grade = 'perfect' | 'near' | 'far' | 'worst'
/**
 * What happens in a Round. Everybody has drunk at `down`. Then the player finds out how it was at
 * `taste`, and each Friend at `friendTastes`, who says so at `friendSpeaks`.
 */
export type RoundEvent = 'came' | 'down' | 'taste' | 'cough' | 'friendTastes' | 'friendSpeaks' | 'over'
/**
 * `coming` is until the Shots stand on the table, `aiming` until the player taps, `tipping` while
 * everybody drinks, and `tasting` while the player reacts.
 */
export type Phase = 'coming' | 'aiming' | 'tipping' | 'tasting'

/** What a Shot does to the body, in beers. */
export const STRENGTH = 0.5
/** How far from the middle each grade reaches. Further out is the worst. */
export const REACHES = { perfect: 0.18, near: 0.45, far: 0.78 }
/** Seconds that it takes to bring the Shots and to drink them. */
const COMING = 1.5
const TIPPING = 0.8
/** When in `COMING`, from 0 to 1, they stand on the table. */
export const PUT_DOWN = 0.6
/** Seconds after which the others wait no longer, and the player drinks without having tapped. */
const PATIENCE = 6
/** How fast the marker swings when sober, and when as drunk as possible. */
const SPEED = { sober: 2.4, drunk: 3.7 }
/** Seconds that the Friends hold theirs up when the player does not drink along. */
const CHEERS = 1
/** Seconds that the player has for their reaction, and that each Friend has for what they say. */
export const TASTING = 2.6
export const SAYING = 2.2
/** Seconds after the player until the first Friend makes a face, and from one to the next. */
const FACES = { first: 0.7, apart: 0.6 }
/** When the player coughs, in seconds after they began to react. */
const COUGHS: Record<Grade, number[]> = { perfect: [], near: [], far: [0.9], worst: [0.1, 0.8, 1.5] }
/** Seconds after a Round was drunk until the next one can be ordered. */
const PAUSE = 20
/** How far off a Friend can be, when sober and when as drunk as possible. */
const LUCK = { sober: 0.85, drunk: 1.2 }

/** `off` is how far the marker was from the middle, from -1 to 1. */
export function gradeOf(off: number): Grade {
  const far = Math.abs(off)
  return far <= REACHES.perfect ? 'perfect' : far <= REACHES.near ? 'near' : far <= REACHES.far ? 'far' : 'worst'
}

/** How well it goes for a Friend. `chance` is random, from 0 to 1. */
export const luck = (alcohol: number, chance: number) => gradeOf(chance * mix(LUCK.sober, LUCK.drunk, alcohol / MOST_DRUNK))

/** Something that is still to come after everybody has drunk, in seconds after that. */
interface Coming {
  at: number
  event: RoundEvent
  friend?: number
}

/** The Rounds of Shots at a table, one at a time. Knows nothing about the screen. */
export class Rounds {
  /** What goes on now, or null while nobody drinks a Shot. */
  phase: Phase | null = null
  /** Seconds since the phase began. */
  since = 0
  /** How well the player did, from their tap until they are done reacting. */
  grade: Grade | null = null
  /** The glasses in front of everybody, or null when there are none. */
  glasses: 'full' | 'empty' | null = null
  /** Whether the player drinks along in this Round. */
  joined = true
  /** How far the marker has swung. */
  private swing = 0
  /** Seconds since everybody drank. */
  private sinceDown = Infinity
  private toCome: Coming[] = []
  private readonly friends: number
  private readonly emit: (event: RoundEvent, friend?: number) => void

  /** `friends` is how many of them drink along. `emit` gets the number of the Friend with the events about them. */
  constructor(friends: number, emit: (event: RoundEvent, friend?: number) => void) {
    this.friends = friends
    this.emit = emit
  }

  /** Where the marker is, from -1 to 1. It starts at one end. */
  get marker() {
    return -Math.cos(this.swing)
  }

  /** How far along the Shots are on their way to the table and whoever brings them back, from 0 to 1, or null. */
  get serving() {
    return this.phase === 'coming' ? this.since / COMING : null
  }

  /** How far the player has emptied theirs, from 0 to 1. */
  get tipped() {
    return this.phase === 'tipping' ? Math.min(1, this.since / TIPPING) : this.phase === 'tasting' ? 1 : 0
  }

  /** Whether the player has their hands full with it. */
  get isOnPlayer() {
    return this.phase !== null && this.joined
  }

  get canOrder() {
    return this.phase === null && !this.toCome.length && this.sinceDown >= PAUSE
  }

  /** Whether Friends still have to react, after the player. */
  get isEnding() {
    return this.phase === null && this.toCome.length > 0
  }

  /** `joined` is false when only the Friends drink. */
  order(joined = true) {
    if (!this.canOrder) return
    this.joined = joined
    this.grade = this.glasses = null
    this.swing = 0
    this.enter('coming')
  }

  /** The player drinks now. */
  tap() {
    if (this.phase === 'aiming' && this.joined) this.drink(gradeOf(this.marker))
  }

  /** The glasses are taken away and nobody reacts any more, because the player does something else. */
  clear() {
    this.toCome = []
    this.glasses = this.grade = null
    this.enter(null)
  }

  /** `alcohol` is how drunk the player is. */
  tick(dt: number, alcohol: number) {
    this.since += dt
    this.sinceDown += dt
    if (this.phase === 'coming') {
      if (!this.glasses && this.since >= COMING * PUT_DOWN) {
        this.glasses = 'full'
        this.emit('came')
      }
      if (this.since >= COMING) this.enter('aiming')
    } else if (this.phase === 'aiming' && !this.joined) {
      if (this.since >= CHEERS) this.enter('tipping')
    } else if (this.phase === 'aiming') {
      this.swing += dt * mix(SPEED.sober, SPEED.drunk, alcohol / MOST_DRUNK)
      if (this.since >= PATIENCE) this.drink('worst')
    } else if (this.phase === 'tipping' && this.since >= TIPPING) this.putDown()
    else if (this.phase === 'tasting' && this.since >= TASTING) {
      this.grade = null
      this.enter(null)
    }
    while (this.toCome.length && this.toCome[0]!.at <= this.sinceDown) {
      const { event, friend } = this.toCome.shift()!
      this.emit(event, friend)
    }
  }

  private drink(grade: Grade) {
    this.grade = grade
    this.enter('tipping')
  }

  private putDown() {
    this.glasses = 'empty'
    this.sinceDown = 0
    this.enter(this.joined ? 'tasting' : null)
    const friends = Array.from({ length: this.friends }, (_, friend) => friend)
    this.toCome = [
      ...(this.joined ? [{ at: 0, event: 'taste' as const }] : []),
      ...(this.grade ? COUGHS[this.grade] : []).map((at) => ({ at, event: 'cough' as const })),
      ...friends.map((friend) => ({ at: FACES.first + friend * FACES.apart, event: 'friendTastes' as const, friend })),
      ...friends.map((friend) => ({ at: TASTING + friend * SAYING, event: 'friendSpeaks' as const, friend })),
      { at: TASTING + this.friends * SAYING, event: 'over' as const },
    ].sort((a, b) => a.at - b.at)
    this.emit('down')
  }

  private enter(phase: Phase | null) {
    this.phase = phase
    this.since = 0
  }
}
