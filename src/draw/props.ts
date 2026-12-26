import type { Point } from '../maths'
import type { Ashtray } from '../places/place'
import type { View } from '../view'
import type { Ink } from './ink'

export function drawBeer(ink: Ink, view: View, place: Point) {
  const { ctx } = ink
  const { x, y, scale: u } = view.at(place.x, place.y)
  const handle = [
    { x: x + 30 * u, y: y - 72 * u },
    { x: x + 56 * u, y: y - 66 * u },
    { x: x + 54 * u, y: y - 28 * u },
    { x: x + 28 * u, y: y - 22 * u },
  ]
  ink.shape(() => ctx.ellipse(x, y, 46 * u, 15 * u, 0, 0, 7), 'rgba(43, 15, 10, 0.28)', 0)
  ink.limb(handle, 9 * u, '#d7e6e8')
  const glass = [
    { x: x - 35 * u, y: y - 96 * u },
    { x: x + 35 * u, y: y - 96 * u },
    { x: x + 31 * u, y },
    { x: x - 31 * u, y },
  ]
  ink.polygon(glass.map((point, i) => ink.wobble(point, i + 300, 0.6)), '#f0a92b', 3.5)
  ink.polygon(
    [
      { x: x - 23 * u, y: y - 82 * u },
      { x: x - 14 * u, y: y - 82 * u },
      { x: x - 13 * u, y: y - 13 * u },
      { x: x - 21 * u, y: y - 13 * u },
    ],
    '#ffd36b',
    0,
  )
  ink.shape(() => {
    ctx.moveTo(x - 39 * u, y - 90 * u)
    for (let i = 0; i < 5; i++) ctx.arc(x + (-30 + i * 15) * u, y - 103 * u - (i % 2) * 7 * u, 13 * u, Math.PI, 0)
    ctx.lineTo(x + 39 * u, y - 90 * u)
    ctx.closePath()
  }, '#fff8ea', 3)
}

export function drawAshtray(ink: Ink, view: View, ashtray: Ashtray) {
  const { ctx } = ink
  const { x, y, scale: u } = view.at(ashtray.x, ashtray.y)
  ink.shape(() => ctx.ellipse(x, y, 44 * u, 24 * u, 0, 0, 7), ashtray.rim, 3.5)
  ink.shape(() => ctx.ellipse(x, y - 4 * u, 32 * u, 14 * u, 0, 0, 7), ashtray.bowl, 2.6)
  ink.limb([{ x: x - 5 * u, y: y - 6 * u }, { x: x + 28 * u, y: y - 20 * u }], 8 * u, '#fff8ea')
}
