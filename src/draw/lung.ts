import { mix } from '../maths'
import { INK, type Ink } from './ink'

const CALM = [250, 150, 160]
const GASPING = [172, 138, 156]

/**
 * The lung with a face that shows the Craving, from calm (0) to desperate (1). It fills the canvas of
 * its own that `ink` draws on. `still` keeps it from trembling.
 */
export function drawLung(ink: Ink, craving: number, time: number, still: boolean) {
  const size = ink.fit()
  if (!size) return
  const { ctx } = ink
  const u = Math.min(size.width, size.height) / 100
  ink.begin(u, still ? 0 : time)
  ctx.clearRect(0, 0, size.width, size.height)
  ctx.save()
  const shiver = still ? 0 : Math.max(0, craving - 0.6) * 5
  ctx.translate(size.width / 2 + Math.sin(time * 47) * shiver * u, size.height / 2 + Math.cos(time * 39) * shiver * u)
  // It breathes deeply when calm and in short gasps when not.
  const breath = still ? 0 : Math.sin(time * mix(1.6, 7, craving ** 2)) * 0.03
  ctx.scale(u * (1 + breath), u * (1 - breath))
  ink.unit = 1

  const colour = `rgb(${CALM.map((from, i) => Math.round(mix(from, GASPING[i]!, craving)))})`
  ink.limb([{ x: 0, y: -40 }, { x: 0, y: -18 }], 9, colour)
  for (const y of [-38, -31, -24]) ink.line([{ x: -3.5, y }, { x: 3.5, y }], 2, INK)
  ink.shape(() => {
    for (const side of [1, -1]) {
      ctx.moveTo(0, -14)
      ctx.bezierCurveTo(side * 6, -34, side * 30, -30, side * 38, 2)
      ctx.bezierCurveTo(side * 46, 34, side * 40, 46, side * 26, 43)
      ctx.bezierCurveTo(side * 12, 40, side * 4, 38, 0, 24)
    }
  }, colour, 6)
  // Without the outline in between, so that both halves make one face.
  ctx.fillStyle = colour
  ctx.fillRect(-9, -10, 18, 34)
  drawFace(ink, craving)
  ctx.restore()
}

function drawFace(ink: Ink, craving: number) {
  const { ctx } = ink
  const curve = (x: number, y: number, wide: number, bend: number) => {
    ctx.beginPath()
    ctx.moveTo(x - wide, y)
    ctx.quadraticCurveTo(x, y + bend, x + wide, y)
    ctx.lineWidth = 4
    ctx.strokeStyle = INK
    ctx.stroke()
  }
  if (craving < 0.3) {
    for (const x of [-17, 17]) {
      curve(x, 2, 7, 7)
      ink.shape(() => ctx.ellipse(x * 1.45, 12, 5, 3.5, 0, 0, 7), 'rgba(226, 80, 90, 0.5)', 0)
    }
    return curve(0, 12, 9, 10)
  }
  const wide = craving < 0.6 ? 8 : craving < 0.9 ? 10 : 13
  for (const x of [-17, 17]) {
    ink.shape(() => ctx.arc(x, 1, wide, 0, 7), '#fff', 3)
    ink.shape(() => ctx.arc(x * 0.88, 2, craving < 0.9 ? 3.6 : 2.4, 0, 7), INK, 0)
    if (craving >= 0.6) ink.line([{ x: x * 0.5, y: -20 }, { x: x * 1.4, y: -13 }], 4, INK)
  }
  if (craving < 0.6) return curve(0, 18, 7, 0)
  // A drop of sweat.
  ink.shape(() => {
    ctx.moveTo(33, -28)
    ctx.quadraticCurveTo(42, -15, 34, -13)
    ctx.quadraticCurveTo(26, -15, 33, -28)
  }, '#8fd0ee', 2.6)
  if (craving < 0.9) return curve(0, 22, 9, -9)
  // Gritted teeth.
  ink.shape(() => ctx.roundRect(-15, 15, 30, 14, 5), '#fff8ea', 3.4)
  ink.line([{ x: -14, y: 22 }, { x: 14, y: 22 }], 2.4, INK)
  for (const x of [-7, 0, 7]) ink.line([{ x, y: 16 }, { x, y: 28 }], 2.4, INK)
}
