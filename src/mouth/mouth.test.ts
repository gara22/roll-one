import { expect, it } from 'vitest'
import { Mouth } from './mouth'
import { SLICES } from '../cigarette'

it('drops the ash of a lit cigarette without putting it out, when shaken', () => {
  const events: string[] = []
  const mouth = new Mouth((event) => events.push(event))
  mouth.lightUp({ tobacco: Array(SLICES).fill(2.2), wetness: Array(SLICES).fill(1), rips: [], filter: null } as never)
  for (let i = 0; i < 200; i++) mouth.tick(0.01, true, false)
  events.length = 0
  mouth.smoking!.shakeOff()
  expect(events).toEqual(['ashFalls'])
  expect(mouth.smoking!.ash).toBe(0)
  expect(mouth.smoking!.lit).toBe(true)
  // There is nothing left to fall.
  mouth.smoking!.shakeOff()
  expect(events).toEqual(['ashFalls'])
})

it('drops no ash once the cigarette is smoked to the end', () => {
  const events: string[] = []
  const mouth = new Mouth((event) => events.push(event))
  mouth.lightUp({ tobacco: Array(SLICES).fill(2.2), wetness: Array(SLICES).fill(1), rips: [], filter: null } as never)
  // In short draws, so that nobody coughs.
  for (let i = 0; i < 20000 && mouth.smoking!.over === null; i++) mouth.tick(0.01, i % 400 < 200, false)
  expect(mouth.smoking!.over).not.toBeNull()
  events.length = 0
  mouth.smoking!.ash = 5
  mouth.smoking!.shakeOff()
  expect(events).toEqual([])
})
