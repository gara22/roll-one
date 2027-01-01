import type { Cigarette } from '../cigarette'
import { Body } from '../body'
import { between, clamp, ease } from '../maths'
import { Drinking, type DrinkingEvent } from './drinking'
import { Smoking, type SmokingEvent } from './smoking'

export type MouthEvent = SmokingEvent | DrinkingEvent | 'ashInBeer' | 'splash' | 'puff' | 'drunkHiccup'

/** Drunk enough for hiccups that come by themselves. */
const HICCUPS = 2
/** Seconds between them. The drunker, the shorter. */
const hiccupPause = (step: number) => between(24, 42) / Math.max(HICCUPS, step)

/**
 * Smoking and drinking go on independently and meet only here: coughing into the beer, breathing out
 * into it, burping out smoke, and what both do to the body.
 */
export class Mouth {
  readonly drinking: Drinking
  /** The cigarette being smoked, or null before one is lit. */
  smoking: Smoking | null = null
  readonly body = new Body()
  /** How far the head is tipped back, from 0 to 1. */
  tip = 0

  private readonly emit: (event: MouthEvent) => void
  private untilHiccup = hiccupPause(HICCUPS)

  constructor(emit: (event: MouthEvent) => void) {
    this.emit = emit
    this.drinking = new Drinking((event) => {
      emit(event)
      // Whatever was in the lungs comes along.
      if ((event === 'burp' || event === 'hiccup') && this.smoking && this.smoking.empty() > 0.08) emit('puff')
    })
  }

  /** Any cigarette can be lit, however badly it was rolled. */
  lightUp(cigarette: Cigarette) {
    const smoking = new Smoking(cigarette, (event) => {
      const { drinking } = this
      if (event === 'ashFalls' && drinking.atMouth && drinking.level > 0) {
        drinking.ash += smoking.ash
        return this.emit('ashInBeer')
      }
      this.emit(event)
      if (event === 'cough' && drinking.atMouth && drinking.splash()) this.emit('splash')
    })
    this.smoking = smoking
    this.emit('lightUp')
  }

  /** Done with this cigarette. The beer stays as it is. */
  throwAway() {
    this.smoking = null
  }

  /** `smoke` and `drink` say whether the player holds each of them down, and `free` whether their hands have nothing else to do. */
  tick(dt: number, smoke: boolean, drink: boolean, free = true) {
    const { body, drinking, smoking } = this
    smoking?.tick(dt, smoke, free && drinking.raised === 0 && !drink)
    drinking.tick(dt, drink)
    if (smoking && drinking.atMouth && smoking.breath > 0) drinking.blowInto(smoking.breath)

    body.drink(drinking.drunk)
    body.inhale(smoking?.inhaled ?? 0)
    body.tick(dt)
    if (body.step >= HICCUPS && drinking.raised === 0) this.untilHiccup -= dt
    if (this.untilHiccup < 0) {
      this.untilHiccup = hiccupPause(body.step)
      this.emit('drunkHiccup')
    }

    // The emptier the glass, the further back the head has to go.
    const back = drinking.sipping * (0.45 + 0.55 * (1 - drinking.level)) + drinking.raised * 0.15 + (smoking?.inhaling ?? 0) * 0.06
    this.tip += (clamp(back, 0, 1) - this.tip) * ease(3.2, dt)
    if (this.tip < 0.0005 && back === 0) this.tip = 0
  }

  /** How close the player is to a cough or a burp, from 0 to 1. */
  get strain() {
    return Math.max(this.smoking?.lungs ?? 0, this.drinking.gas - 0.1)
  }
}
