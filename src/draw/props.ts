import type { Ashtray } from '../places/place'
import type { View } from '../view'
import type { Ink } from './ink'

export function drawAshtray(ink: Ink, view: View, ashtray: Ashtray) {
  const { ctx } = ink
  const { x, y, scale: u } = view.at(ashtray.x, ashtray.y)
  ink.shape(() => ctx.ellipse(x, y, 44 * u, 24 * u, 0, 0, 7), ashtray.rim, 3.5)
  ink.shape(() => ctx.ellipse(x, y - 4 * u, 32 * u, 14 * u, 0, 0, 7), ashtray.bowl, 2.6)
  ink.limb([{ x: x - 5 * u, y: y - 6 * u }, { x: x + 28 * u, y: y - 20 * u }], 8 * u, '#fff8ea')
}
