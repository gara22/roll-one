import type { Leavings, Stub } from '../ashtray'
import { noise, type Point } from '../maths'
import type { Ashtray } from '../places/place'
import type { View } from '../view'
import type { Ink } from './ink'

export const ASH = { light: '#b5b0b8', dark: '#6d6870' }

export function drawAshtray(ink: Ink, view: View, ashtray: Ashtray, { ash, stubs }: Leavings) {
  const { ctx } = ink
  const { x, y, scale: u } = view.at(ashtray.x, ashtray.y)
  ink.shape(() => ctx.ellipse(x, y, 44 * u, 24 * u, 0, 0, 7), ashtray.rim, 3.5)
  ink.shape(() => ctx.ellipse(x, y - 4 * u, 32 * u, 14 * u, 0, 0, 7), ashtray.bowl, 2.6)
  if (ash > 0) {
    const wide = Math.min(29, 9 + Math.sqrt(ash) * 2.1)
    ink.shape(() => ctx.ellipse(x, y - 4 * u, wide * u, wide * 0.42 * u, 0, 0, 7), ASH.light, 1.6)
    for (let i = 0; i < Math.min(22, ash); i++) {
      const [turn, out] = [noise(i + 20) * 6.3, Math.sqrt(noise(i + 70)) * wide * 0.85]
      ink.shape(() => ctx.arc(x + Math.cos(turn) * out * u, y + (Math.sin(turn) * out * 0.42 - 4) * u, 1.8 * u, 0, 7), ASH.dark, 0)
    }
  }
  ink.limb([{ x: x - 5 * u, y: y - 6 * u }, { x: x + 28 * u, y: y - 20 * u }], 8 * u, '#fff8ea')
  stubs.forEach((stub, i) => drawStub(ink, { x: x + (noise(i + 5) - 0.5) * 26 * u, y: y - (5 + Math.min(i, 10) * 0.9) * u }, u, stub, i))
}

/** A stub with its burnt end in the ashtray, bent where it was pressed down. */
function drawStub(ink: Ink, at: Point, u: number, { left, paper, filter }: Stub, i: number) {
  // They stick out to all sides but the front.
  const turn = -0.25 - ((i * 0.618 + 0.55) % 1) * 2.65
  const long = 17 + left * 30
  const along = (far: number): Point => ({ x: at.x + Math.cos(turn) * far * u, y: at.y + Math.sin(turn) * far * 0.62 * u })
  const bend = { x: at.x + (noise(i + 40) - 0.5) * 9 * u, y: at.y + 2 * u }
  ink.limb([bend, along(6), along(long)], 8 * u, paper)
  if (filter) ink.line([along(long - 8), along(long)], 8 * u, filter)
  ink.line([bend, along(3)], 7 * u, '#4a4245')
}

/** Ash that fell on the table. */
export function drawHeaps(ink: Ink, view: View, { heaps }: Leavings) {
  const { ctx } = ink
  for (const heap of heaps) {
    const { x, y, scale: u } = view.at(heap.x, heap.y)
    const seed = Math.round(heap.x * 7 + heap.y)
    const wide = 4 + Math.sqrt(heap.ash) * 2.6
    ink.shape(() => ctx.ellipse(x, y, wide * u, wide * 0.5 * u, noise(seed) - 0.5, 0, 7), ASH.light, 1.8)
    for (let i = 0; i < 9; i++) {
      const [turn, out] = [noise(seed + i) * 6.3, (0.3 + noise(seed + i + 30) * 1.5) * wide]
      const at = { x: x + Math.cos(turn) * out * u, y: y + Math.sin(turn) * out * 0.55 * u }
      ink.shape(() => ctx.arc(at.x, at.y, (1 + noise(seed + i + 60) * 1.6) * u, 0, 7), i % 3 ? ASH.light : ASH.dark, i % 3 ? 1 : 0)
    }
  }
}
