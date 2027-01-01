import { describe, expect, it } from 'vitest'
import { MOST_INSISTENT, Pourer, type PourerEvent, STAYS, WAITS } from './pourer'

function meet() {
  const events: PourerEvent[] = []
  const pourer = new Pourer((event) => events.push(event))
  /** Runs until the next offer. Returns how many seconds that took. */
  const nextOffer = (free = true, most = 200) => {
    let time = 0
    for (; time < most && !pourer.isOffering; time += 0.05) pourer.tick(0.05, free)
    return time
  }
  const pass = (seconds: number) => {
    for (let time = 0; time < seconds; time += 0.05) pourer.tick(0.05, true)
  }
  return { pourer, events, nextOffer, pass }
}

describe('a Pourer', () => {
  it('comes by themselves, and only when the player has time', () => {
    const { pourer, nextOffer } = meet()
    nextOffer(false)
    expect(pourer.isOffering).toBe(false)
    expect(nextOffer()).toBeLessThan(0.1)
    expect(pourer.mood).toBe('friendly')
  })

  it('gets pushier and comes back sooner with every no, until there is no saying no', () => {
    const { pourer, nextOffer } = meet()
    nextOffer()
    const moods = []
    for (let i = 0; i < MOST_INSISTENT; i++) {
      expect(pourer.canRefuse).toBe(true)
      pourer.refuse()
      expect(nextOffer()).toBeLessThan(39)
      moods.push(pourer.mood)
    }
    expect(moods).toEqual(['offended', 'pushy', 'pushy'])
    expect(pourer.canRefuse).toBe(false)
    pourer.refuse()
    expect(pourer.isOffering).toBe(true)
  })

  it('is polite again after a yes, and takes their time', () => {
    const { pourer, nextOffer } = meet()
    nextOffer()
    pourer.refuse()
    nextOffer()
    pourer.accept()
    expect(pourer.mood).toBe('delighted')
    expect(nextOffer()).toBeGreaterThan(59)
    expect(pourer.mood).toBe('friendly')
  })

  it('takes silence as a yes', () => {
    const { pourer, events, nextOffer, pass } = meet()
    nextOffer()
    pass(WAITS - 0.2)
    expect(events).toEqual(['offers'])
    pass(0.4)
    expect(events).toEqual(['offers', 'accepted'])
    pass(STAYS.accepted + 0.1)
    expect(pourer.state).toBeNull()
  })

  it('takes only one answer', () => {
    const { pourer, events, nextOffer } = meet()
    pourer.accept()
    nextOffer()
    pourer.refuse()
    pourer.accept()
    expect(events).toEqual(['offers', 'refused'])
  })
})
