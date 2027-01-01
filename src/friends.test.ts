import { describe, expect, it } from 'vitest'
import { KAREZS } from './character'
import { type Around, Friend } from './friends'

const around: Around = { drunk: 0, serving: false, round: null, outside: false, maySmoke: true, calm: false }

describe('a Friend in a Round', () => {
  it('holds the Shot up while the player aims, and drinks no beer', () => {
    const friend = new Friend(KAREZS, () => {})
    // The player is far ahead, which makes anybody drink in a hurry.
    for (let i = 0; i < 1000; i++) friend.tick(0.01, { ...around, drunk: 3, round: 'aiming' })
    expect(friend.level).toBe(1)
    expect(friend.shot).toBeGreaterThan(0.5)
    expect(friend.shot).toBeLessThan(0.8)
  })

  it('goes back to their beer afterwards', () => {
    const friend = new Friend(KAREZS, () => {})
    for (let i = 0; i < 300; i++) friend.tick(0.01, { ...around, drunk: 3, round: 'aiming' })
    for (let i = 0; i < 1000; i++) friend.tick(0.01, { ...around, drunk: 3 })
    expect(friend.shot).toBeLessThan(0.01)
    expect(friend.drunk).toBeGreaterThan(1)
  })
})
