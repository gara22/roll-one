import type { Hold } from '../holds'
import { INK, type Ink } from './ink'
import type { View } from '../view'

/** The faint sign that marks half of the screen. Pale means that the player first has to let go. */
export function drawHoldIcon(ink: Ink, view: View, hold: Hold, spent: boolean) {
  const { ctx } = ink
  const { width, height, closeUp: u } = view
  const side = hold === 'smoke' ? -1 : 1
  const at = { x: width / 2 + side * Math.min(width / 2 - 44, 270 * u), y: height - 70 }
  ctx.save()
  ctx.globalAlpha = spent ? 0.3 : 0.65
  ctx.translate(at.x, at.y)
  ink.shape(() => ctx.arc(0, 0, 30, 0, 7), '#fff8ea', 3.5)
  if (hold === 'smoke') {
    const stick = (from: [number, number], to: [number, number], thick: number, colour: string) =>
      ink.line([{ x: from[0], y: from[1] }, { x: to[0], y: to[1] }], thick, colour)
    stick([-15, 8], [13, -5], 13, INK)
    stick([-15, 8], [13, -5], 7, '#fffdf6')
    stick([10, -3.6], [13, -5], 7, '#f0642a')
  } else {
    ink.shape(() => ctx.roundRect(-11, -9, 22, 25, 3), '#f0a92b', 3)
    ink.shape(() => ctx.roundRect(-13, -16, 26, 10, 5), '#fff8ea', 3)
  }
  ctx.restore()
}
