import { mix } from '../maths'
import type { Spot } from '../view'
import type { Ink } from './ink'

/** The glass in units of its own: its height, half its width at the bottom and at the rim, and how round both look from above. */
const TALL = 50
const BOTTOM = { x: 15.5, y: 3.4 }
const RIM = { x: 22.5, y: 5.6 }
/** From where to where there is something to drink, as parts of the height. Below that is thick glass. */
const FILLED = { from: 0.17, to: 0.8 }
/** Below this size the small print is only a smudge, in pixels per unit. */
const LEGIBLE = 1.6
const RED = '#cf2f36'
const SILVER = '#f3ead6'
const GOLD = '#e2b02e'
const GREEN = '#2c7a3c'
const LINE = '#2b1a10'

/** A souvenir of a Shot glass, with the coat of arms on it. `colour` is what is in it, or null when it is empty. */
export function drawCrestGlass(ink: Ink, { x, y, scale: u }: Spot, colour: string | null) {
  const { ctx } = ink
  const at = (up: number) => ({ y: -up * TALL, rx: mix(BOTTOM.x, RIM.x, up), ry: mix(BOTTOM.y, RIM.y, up) })
  /** The round wall between two heights. */
  const wall = (from: number, to: number) => {
    const [low, high] = [at(from), at(to)]
    ctx.beginPath()
    ctx.moveTo(-high.rx, high.y)
    ctx.lineTo(-low.rx, low.y)
    ctx.ellipse(0, low.y, low.rx, low.ry, 0, Math.PI, 0, true)
    ctx.lineTo(high.rx, high.y)
    ctx.ellipse(0, high.y, high.rx, high.ry, 0, 0, Math.PI, true)
  }
  const ring = (up: number) => {
    const { y: middle, rx, ry } = at(up)
    ctx.beginPath()
    ctx.ellipse(0, middle, rx, ry, 0, 0, 7)
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(u, u)
  ctx.lineJoin = ctx.lineCap = 'round'
  wall(0, 1)
  ctx.fillStyle = 'rgba(222, 232, 232, 0.6)'
  ctx.fill()
  if (colour) {
    wall(FILLED.from, FILLED.to)
    ctx.fillStyle = colour
    ctx.fill()
    ring(FILLED.to)
    ctx.fillStyle = 'rgba(120, 78, 10, 0.3)'
    ctx.fill()
  }
  // The light in the thick bottom.
  ctx.beginPath()
  ctx.ellipse(0, -3.2, 11, 2, 0, 0, 7)
  ctx.fillStyle = colour ?? 'rgba(255, 255, 255, 0.5)'
  ctx.fill()
  drawCrest(ctx, u)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.beginPath()
  ctx.moveTo(-18.6, -40)
  ctx.lineTo(-15.6, -39.4)
  ctx.lineTo(-13.4, -11)
  ctx.lineTo(-15, -11.5)
  ctx.fill()
  wall(0, 1)
  ctx.lineWidth = (3.2 * ink.unit) / u
  ctx.strokeStyle = LINE
  ctx.stroke()
  ring(1)
  ctx.stroke()
  ctx.restore()
}

/** The crown, the shield under it, and the word below that. */
function drawCrest(ctx: CanvasRenderingContext2D, pixels: number) {
  ctx.save()
  ctx.translate(-1, -28.5)
  ctx.strokeStyle = LINE
  ctx.lineWidth = 0.7
  const shield = () => {
    ctx.beginPath()
    ctx.moveTo(-9, 0)
    ctx.lineTo(9, 0)
    ctx.lineTo(8.6, 12)
    ctx.quadraticCurveTo(7.6, 18.4, 0, 21)
    ctx.quadraticCurveTo(-7.6, 18.4, -8.6, 12)
    ctx.closePath()
  }
  ctx.save()
  shield()
  ctx.clip()
  ctx.fillStyle = RED
  ctx.fillRect(-10, 0, 20, 22)
  ctx.fillStyle = SILVER
  for (const stripe of [1, 3, 5, 7]) ctx.fillRect(-10, stripe * 2.62, 10, 2.62)
  // Three hills, with a small crown that the cross stands in.
  ctx.fillStyle = GREEN
  ctx.beginPath()
  ctx.ellipse(1.6, 17.4, 2.8, 3.4, 0, 0, 7)
  ctx.ellipse(4.6, 16.6, 2.6, 4, 0, 0, 7)
  ctx.ellipse(7.8, 17.4, 2.8, 3.4, 0, 0, 7)
  ctx.rect(0, 17, 10, 6)
  ctx.fill()
  ctx.fillStyle = SILVER
  ctx.fillRect(3.8, 1.8, 1.6, 11)
  ctx.fillRect(2.3, 3.6, 4.6, 1.6)
  ctx.fillRect(1.3, 7.2, 6.6, 1.6)
  ctx.fillStyle = GOLD
  ctx.fillRect(2.8, 11.6, 3.6, 1.5)
  ctx.restore()
  shield()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 21)
  ctx.stroke()
  ctx.fillStyle = GOLD
  ctx.beginPath()
  ctx.moveTo(-8.2, -3)
  ctx.quadraticCurveTo(-8, -9.4, 0, -9.8)
  ctx.quadraticCurveTo(8, -9.4, 8.2, -3)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.rect(-8.6, -3.6, 17.2, 3.6)
  ctx.rect(-1.5, -9.6, 3, 6)
  ctx.fill()
  ctx.stroke()
  for (const [x, y, colour] of [[-6, -1.8, RED], [0, -1.8, '#2b4fa8'], [6, -1.8, RED], [-4.6, -6, '#2b4fa8'], [4.6, -6, '#2b4fa8'], [0, -6.6, RED]] as const) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.arc(x, y, 1.1, 0, 7)
    ctx.fill()
  }
  // The cross on top, which has been crooked for centuries.
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(0, -10)
  ctx.lineTo(-1.4, -13.6)
  ctx.moveTo(-2.7, -11.5)
  ctx.lineTo(1.1, -12.9)
  ctx.stroke()
  if (pixels >= LEGIBLE) {
    ctx.fillStyle = LINE
    ctx.font = '700 4.4px Nunito, system-ui, sans-serif'
    ctx.textAlign = 'center'
    const word = 'HUNGARY'
    for (let i = 0; i < word.length; i++) {
      const aside = (i - (word.length - 1) / 2) / 3
      ctx.save()
      ctx.translate(aside * 11, 26.4 - aside * aside * 4)
      ctx.rotate(-aside * 0.5)
      ctx.fillText(word[i]!, 0, 0)
      ctx.restore()
    }
  }
  ctx.restore()
}
