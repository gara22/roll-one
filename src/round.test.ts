import { describe, expect, it } from 'vitest'
import { gradeOf, luck, Rounds, type RoundEvent } from './round'

/** Runs `rounds` in small steps until `done`, or for `seconds`. Returns how long that took. */
function run(rounds: Rounds, seconds: number, { alcohol = 0, done = () => false as boolean } = {}) {
  let time = 0
  for (; time < seconds && !done(); time += 0.01) rounds.tick(0.01, alcohol)
  return time
}

function aimed(events: string[] = [], friends = 2) {
  const rounds = new Rounds(friends, (event: RoundEvent, friend?: number) => events.push(friend === undefined ? event : `${event} ${friend}`))
  rounds.order()
  run(rounds, 5, { done: () => rounds.phase === 'aiming' })
  return rounds
}

describe('the timing', () => {
  it('gets worse the further the marker is from the middle', () => {
    expect([0, 0.1, -0.1, 0.3, -0.3, 0.6, -0.6, 0.95, -1].map(gradeOf)).toEqual(['perfect', 'perfect', 'perfect', 'near', 'near', 'far', 'far', 'worst', 'worst'])
  })

  it('is what the player is judged by', () => {
    const rounds = aimed()
    run(rounds, 5, { done: () => Math.abs(rounds.marker) < 0.03 })
    rounds.tap()
    expect(rounds.grade).toBe('perfect')
  })

  it('is as bad as can be for whoever taps at once', () => {
    const rounds = aimed()
    rounds.tap()
    expect(rounds.grade).toBe('worst')
  })
})

describe('while aiming', () => {
  it('swings faster for whoever is drunk', () => {
    const secondsToMiddle = (alcohol: number) => {
      const rounds = aimed()
      return run(rounds, 5, { alcohol, done: () => rounds.marker >= 0 })
    }
    expect(secondsToMiddle(4)).toBeLessThan(secondsToMiddle(2))
    expect(secondsToMiddle(2)).toBeLessThan(secondsToMiddle(0))
  })

  it('is drunk in the worst way after about 6 seconds without a tap', () => {
    const rounds = aimed()
    run(rounds, 5.8)
    expect(rounds.phase).toBe('aiming')
    run(rounds, 0.4)
    expect(rounds.phase).toBe('tipping')
    expect(rounds.grade).toBe('worst')
  })

  it('counts only the first tap, and none before the Shots are there', () => {
    const rounds = new Rounds(1, () => {})
    rounds.order()
    rounds.tap()
    expect(rounds.grade).toBeNull()
    run(rounds, 5, { done: () => rounds.phase === 'aiming' })
    rounds.tap()
    run(rounds, 0.5)
    rounds.tap()
    expect(rounds.grade).toBe('worst')
  })
})

/** Drinks a Shot with the marker at least `off` from the middle, and returns everything that comes of it. */
function drunkAt(off: number, friends = 2) {
  const events: string[] = []
  const rounds = aimed(events, friends)
  run(rounds, 5, { done: () => rounds.marker >= off })
  rounds.tap()
  run(rounds, 15)
  return { rounds, events }
}
const coughs = (events: string[]) => events.filter((event) => event.startsWith('cough')).length

describe('after the Shot', () => {
  it('lets the player react first, and then every Friend, who speak in turns', () => {
    const { events } = drunkAt(0)
    expect(events).toEqual(['came', 'down', 'taste', 'friendTastes 0', 'friendTastes 1', 'friendSpeaks 0', 'friendSpeaks 1', 'over'])
  })

  it('makes nobody cough who did well or nearly so', () => {
    expect(coughs(drunkAt(0).events)).toBe(0)
    expect(coughs(drunkAt(0.25).events)).toBe(0)
  })

  it('makes the player cough once when far off, and more at worst', () => {
    expect(coughs(drunkAt(0.55).events)).toBe(1)
    expect(coughs(drunkAt(0.85).events)).toBeGreaterThan(1)
  })
})

describe('ordering', () => {
  it('has to wait about 20 seconds after a Round was drunk', () => {
    const rounds = aimed()
    expect(rounds.canOrder).toBe(false)
    rounds.tap()
    run(rounds, 18)
    expect(rounds.canOrder).toBe(false)
    rounds.order()
    expect(rounds.phase).toBeNull()
    run(rounds, 4)
    expect(rounds.canOrder).toBe(true)
  })

  it('leaves the rest of the reactions out when the player goes on to something else', () => {
    const events: string[] = []
    const rounds = aimed(events)
    rounds.tap()
    run(rounds, 1)
    rounds.clear()
    events.length = 0
    run(rounds, 10)
    expect(events).toEqual([])
    expect(rounds.glasses).toBeNull()
  })
})

describe('the luck of a Friend', () => {
  it('runs from perfect to worst, and gets worse with drink', () => {
    expect(luck(0, 0)).toBe('perfect')
    expect(luck(4, 0.99)).toBe('worst')
    const order = ['perfect', 'near', 'far', 'worst']
    const average = (alcohol: number) => Array.from({ length: 100 }, (_, i) => order.indexOf(luck(alcohol, i / 100))).reduce((a, b) => a + b) / 100
    expect(average(4)).toBeGreaterThan(average(0))
  })
})

describe('a Round without the player', () => {
  it('is drunk by the Friends alone, without waiting for a tap', () => {
    const events: string[] = []
    const rounds = new Rounds(2, (event, friend) => events.push(friend === undefined ? event : `${event} ${friend}`))
    rounds.order(false)
    expect(rounds.isOnPlayer).toBe(false)
    run(rounds, 20, { done: () => rounds.phase === 'aiming' })
    rounds.tap()
    expect(rounds.phase).toBe('aiming')
    run(rounds, 20)
    expect(rounds.grade).toBeNull()
    expect(events).toEqual(['came', 'down', 'friendTastes 0', 'friendTastes 1', 'friendSpeaks 0', 'friendSpeaks 1', 'over'])
  })

  it('has the player back in the next one', () => {
    const rounds = new Rounds(1, () => {})
    rounds.order(false)
    run(rounds, 30)
    rounds.order()
    expect(rounds.isOnPlayer).toBe(true)
  })
})
