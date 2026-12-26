import { noise } from '../maths'
import type { View } from '../view'
import type { Ink } from './ink'

const BACK = -95
const HALF_WIDTH = 1500

/** The fixed setting for now: a pub table with the bar behind it, seen from the player's seat. */
export function drawTable(ink: Ink, view: View) {
  const back = view.at(200, BACK)
  drawBar(ink, view, back.y, back.scale)
  const corner = (x: number, y: number) => view.at(x, y)
  ink.polygon(
    [corner(200 - HALF_WIDTH, BACK), corner(200 + HALF_WIDTH, BACK), corner(200 + HALF_WIDTH, 640), corner(200 - HALF_WIDTH, 640)],
    '#b5673a',
    4,
  )
  for (let i = -14; i <= 14; i++) {
    const x = 245 + i * 90
    ink.line([view.at(x, BACK + 3), view.at(x, 640)], 2.4 * ink.unit, '#8a4b2a')
    // A little wood grain on each plank.
    const y = BACK + 60 + noise(i + 50) * 420
    ink.line([view.at(x + 30, y), view.at(x + 32, y + 70)], 1.6 * ink.unit, '#a65c33')
    ink.line([view.at(x + 55, y + 190), view.at(x + 54, y + 235)], 1.6 * ink.unit, '#a65c33')
  }
  drawBeer(ink, view)
  drawAshtray(ink, view)
}

function drawBar(ink: Ink, view: View, floor: number, u: number) {
  const { ctx } = ink
  const { width } = view
  const middle = view.at(200, BACK).x
  ctx.fillStyle = '#6b2f28'
  ctx.fillRect(0, 0, width, floor + 5)
  ctx.fillStyle = '#7c3a2e'
  for (let x = (middle % (70 * u)) - 70 * u; x < width; x += 70 * u) ctx.fillRect(x, 0, 34 * u, floor)

  const shelf = floor - 105 * u
  const half = Math.ceil(width / (42 * u) / 2)
  for (let i = -half; i <= half; i++) {
    const x = middle + i * 42 * u
    const tall = (46 + noise(i + 60) * 34) * u
    const colour = ['#d9552f', '#7fae6b', '#e8b13d', '#8bb8c9'][(i + 400) % 4]!
    ink.shape(() => ctx.rect(x - 5 * u, shelf - tall - 18 * u, 10 * u, 22 * u), colour, 2.6)
    ink.shape(() => ctx.roundRect(x - 13 * u, shelf - tall, 26 * u, tall, 5 * u), colour, 2.6)
    ink.shape(() => ctx.rect(x - 8 * u, shelf - tall * 0.65, 16 * u, tall * 0.32), '#fff8ea', 0)
  }
  ink.shape(() => ctx.rect(-9, shelf, width + 18, 12 * u), '#a65c33', 2.6)
  ink.shape(() => ctx.rect(-9, floor - 50 * u, width + 18, 80 * u), '#4a2418', 3.5)
  ink.shape(() => ctx.rect(-9, floor - 60 * u, width + 18, 14 * u), '#c47a45', 3)

  const tap = middle - 40 * u
  ;['#c22a1c', '#2f7a6d', '#e8b13d'].forEach((colour, i) =>
    ink.shape(() => ctx.roundRect(tap + (i - 1.2) * 30 * u, floor - 116 * u, 12 * u, 38 * u, 5 * u), colour, 2.6),
  )
  ink.shape(() => ctx.roundRect(tap - 52 * u, floor - 84 * u, 104 * u, 15 * u, 7 * u), '#e9d6a0', 2.6)

  const sign = { x: middle - 118 * u, y: floor - 245 * u }
  ink.shape(() => ctx.roundRect(sign.x - 46 * u, sign.y - 38 * u, 92 * u, 76 * u, 6 * u), '#fff8ea', 3)
  ink.line([{ x: sign.x - 22 * u, y: sign.y + 7 * u }, { x: sign.x + 22 * u, y: sign.y - 5 * u }], 8 * u, '#2b0f0a')
  ctx.beginPath()
  ctx.arc(sign.x, sign.y, 28 * u, 0, 7)
  ctx.lineWidth = 7 * u
  ctx.strokeStyle = '#c22a1c'
  ctx.stroke()
  ink.line([{ x: sign.x - 19 * u, y: sign.y - 19 * u }, { x: sign.x + 19 * u, y: sign.y + 19 * u }], 7 * u, '#c22a1c')

  const lamp = middle + 105 * u
  const shade = floor - 235 * u
  ink.line([{ x: lamp, y: 0 }, { x: lamp, y: shade - 40 * u }], 4 * u, '#2b0f0a')
  ink.polygon(
    [
      { x: lamp - 20 * u, y: shade - 45 * u },
      { x: lamp + 20 * u, y: shade - 45 * u },
      { x: lamp + 52 * u, y: shade },
      { x: lamp - 52 * u, y: shade },
    ],
    '#ffcf4a',
    3,
  )
}

function drawBeer(ink: Ink, view: View) {
  const { ctx } = ink
  const { x, y, scale: u } = view.at(352, 12)
  const handle = [
    { x: x + 30 * u, y: y - 72 * u },
    { x: x + 56 * u, y: y - 66 * u },
    { x: x + 54 * u, y: y - 28 * u },
    { x: x + 28 * u, y: y - 22 * u },
  ]
  ink.shape(() => ctx.ellipse(x, y, 46 * u, 15 * u, 0, 0, 7), '#8a4b2a', 0)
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

function drawAshtray(ink: Ink, view: View) {
  const { ctx } = ink
  const { x, y, scale: u } = view.at(48, 5)
  ink.shape(() => ctx.ellipse(x, y, 44 * u, 24 * u, 0, 0, 7), '#7fa7b5', 3.5)
  ink.shape(() => ctx.ellipse(x, y - 4 * u, 32 * u, 14 * u, 0, 0, 7), '#4c6b78', 2.6)
  ink.limb([{ x: x - 5 * u, y: y - 6 * u }, { x: x + 28 * u, y: y - 20 * u }], 8 * u, '#fff8ea')
}
