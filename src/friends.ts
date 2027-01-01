import { Body } from './body'
import { type Character, CHARACTERS } from './character'
import { between, ease } from './maths'
import { SERVED, SERVICE } from './mouth/drinking'
import type { Grade, Phase } from './round'

/** More Friends than this find no seat. */
const MOST = 3
/** Seconds between two sips, before the pace of whoever drinks. */
const PAUSE = [6, 13] as const
/** What part of a glass one sip is, and one of somebody who has to catch up. */
const SIP = { usual: 0.12, hasty: 0.5 }
/** Seconds that a sip or an inhale takes, once the hand is up. */
const AT_MOUTH = 1.1
/** Seconds between two sips of somebody who has to catch up. */
const HASTE = 0.4
/** Seconds that an empty glass stands there before they get a new one. */
const THIRST = [2, 5] as const
/** Seconds between two inhales, that a cigarette lasts, and until the next one at a table. */
const INHALES = [4, 9] as const
const LASTS = [50, 80] as const
const WITHOUT = [30, 80] as const
/** Seconds after lighting up or coming Outside until the first inhale. */
const FIRST = 1.5

/** How far up they hold their Shot while the player aims, from 0 to 1. */
const TOAST = 0.62

/** What goes on around the Friends. */
export interface Around {
  /** Beers the player has drunk, with the part of the one on the table. */
  drunk: number
  /** Whether a beer is on its way to the player. */
  serving: boolean
  /** What goes on in a Round of Shots, or null. */
  round: Phase | null
  outside: boolean
  maySmoke: boolean
  /** For people who asked for less motion: hands are where they should be at once. */
  calm: boolean
}

/** Somebody who came along: how they drink, get drunk and smoke by themselves. Knows nothing about how they are drawn. */
export class Friend {
  readonly character: Character
  /** Only how drunk they are matters. They have no Craving. */
  readonly body = new Body()
  /** Beer left in their glass, from 1 to 0, and how far along a new one is, as in `Drinking`. */
  level = 1
  serving: number | null = null
  /** How far the glass and the cigarette are up, from 0 to 1. */
  glass = 0
  cigarette = 0
  /** How far their Shot is up, from 0 to 1, and how it tasted, while that can be seen on their face. */
  shot = 0
  taste: Grade | null = null
  /** Whether they have a lit one. */
  lit = false
  /** Whether they are talking. Nobody drinks or smokes meanwhile. */
  talking = false
  private emptied = 0
  private doing: 'sip' | 'inhale' | null = null
  /** What is left of the current sip or inhale, in seconds. */
  private left = 0
  private size = 0
  private untilSip: number
  private untilInhale = 0
  private untilBeer = 0
  /** Until they light up or are done, at a table. */
  private untilChange = between(5, 40)
  private wasOutside = false
  private readonly onExhale: (friend: Friend) => void

  constructor(character: Character, onExhale: (friend: Friend) => void) {
    this.character = character
    this.onExhale = onExhale
    this.untilSip = between(2, PAUSE[1])
  }

  /** Beers drunk so far, with the part of the one in front of them. */
  get drunk() {
    return this.emptied + (this.level > 0 ? 1 - this.level : 0)
  }

  tick(dt: number, around: Around) {
    this.body.tick(dt)
    this.smoke(dt, around)
    if (!around.outside) this.drink(dt, around)
    if (this.talking || around.round) this.stop()
    this.left -= this.isUp ? dt : 0
    if (this.doing && this.left <= 0) {
      if (this.doing === 'inhale') this.onExhale(this)
      this.stop()
    }
    const rate = around.calm ? 1 : ease(5, dt)
    this.glass += ((this.doing === 'sip' ? 1 : 0) - this.glass) * rate
    this.shot += ((around.round === 'aiming' ? TOAST : around.round === 'tipping' ? 1 : 0) - this.shot) * rate
    this.cigarette += ((this.doing === 'inhale' ? 1 : 0) - this.cigarette) * rate
  }

  /** Whether what they are about to do has reached their mouth. */
  private get isUp() {
    return this.doing !== null && (this.doing === 'sip' ? this.glass : this.cigarette) > 0.9
  }

  private start(doing: 'sip' | 'inhale') {
    this.doing = doing
    this.left = AT_MOUTH
  }

  private stop() {
    this.doing = null
  }

  /** Never more than a beer ahead of the player or behind. */
  private drink(dt: number, { drunk, serving, round }: Around) {
    if (this.serving !== null) {
      this.serving += dt / SERVICE
      if (this.serving >= SERVED.there) this.level = 1
      if (this.serving >= 1) this.serving = null
      return
    }
    if (round) return
    const late = drunk - this.drunk >= 1 - SIP.hasty
    if (this.level === 0) {
      this.untilBeer -= dt
      // With the player's, if that one is coming anyway, and at once for whoever is behind.
      if ((this.untilBeer <= 0 || late || serving) && this.glass < 0.05) this.serving = 0
      return
    }
    if (this.doing === 'sip') {
      if (!this.isUp) return
      const beer = Math.min(this.level, (this.size * dt) / AT_MOUTH)
      this.body.drink(beer)
      this.level -= beer
      if (this.level > 0.02) return
      this.level = 0
      this.emptied++
      this.untilBeer = between(...THIRST)
      return this.stop()
    }
    this.untilSip -= dt
    if (late) this.untilSip = Math.min(this.untilSip, HASTE)
    this.size = late ? SIP.hasty : SIP.usual
    if (this.untilSip > 0 || this.doing || this.talking || this.drunk + this.size - drunk > 1) return
    this.untilSip = between(...PAUSE) / this.character.asFriend.pace
    this.start('sip')
  }

  private smoke(dt: number, { outside, maySmoke }: Around) {
    if (outside !== this.wasOutside) {
      this.wasOutside = outside
      this.stop()
      // That is what they came for. Back at a table they have just had one.
      this.lit = outside
      this.untilInhale = FIRST + between(0, 3)
      this.untilChange = between(...WITHOUT)
    }
    if (!maySmoke) {
      this.lit = false
      return
    }
    if (!outside) {
      this.untilChange -= dt
      if (this.untilChange <= 0 && !this.doing) {
        this.lit = !this.lit
        this.untilChange = this.lit ? between(...LASTS) : between(...WITHOUT)
        this.untilInhale = FIRST
      }
    }
    if (!this.lit || this.doing || this.talking) return
    this.untilInhale -= dt
    if (this.untilInhale > 0) return
    this.untilInhale = between(...INHALES)
    this.start('inhale')
  }
}

/** Who comes along with `player`: at random at least one of the others, at most all of them. The Character with the id `host` always does. */
export function invite(player: Character, host: string | undefined, onExhale: (friend: Friend) => void): Friend[] {
  const others = Object.values(CHARACTERS).filter(({ id }) => id !== player.id)
  const count = 1 + Math.floor(Math.random() * Math.min(MOST, others.length))
  const order = others.map((character) => ({ character, key: character.id === host ? -1 : Math.random() })).sort((a, b) => a.key - b.key)
  return order.slice(0, count).map(({ character }) => new Friend(character, onExhale))
}
