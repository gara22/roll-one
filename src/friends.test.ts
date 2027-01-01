import { describe, expect, it } from 'vitest'
import { CHARACTERS, KAREZS, KISRACZ } from './character'
import { type Around, Friend, invite } from './friends'
import { PLACES } from './places'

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

describe('who comes along', () => {
  const evenings = (player: typeof KAREZS, host?: string) =>
    Array.from({ length: 200 }, () => invite(player, host, () => {}).map(({ character }) => character.id))

  it('always includes the Host, and others only by chance', () => {
    const all = evenings(KISRACZ, KAREZS.id)
    expect(all.every((ids) => ids.includes(KAREZS.id))).toBe(true)
    expect(new Set(all.map((ids) => ids.length)).size).toBeGreaterThan(1)
  })

  it('never includes the player, not even as the Host', () => {
    expect(evenings(KAREZS, KAREZS.id).every((ids) => ids.length > 0 && !ids.includes(KAREZS.id))).toBe(true)
  })

  it('is up to chance without a Host', () => {
    expect(evenings(KISRACZ).some((ids) => !ids.includes(KAREZS.id))).toBe(true)
  })

  it('has a Host who exists wherever a Place names one', () => {
    const ids = Object.values(CHARACTERS).map(({ id }) => id)
    for (const { host } of Object.values(PLACES)) if (host) expect(ids).toContain(host)
    expect(PLACES.bakto!.host).toBe(KAREZS.id)
  })
})
