import { clamp, mix, noise, type Point } from '../maths'
import type { Paper } from '../supplies'
import type { Ink } from './ink'

/** One slice of something rolled up. `angle` is the direction towards the lit end. */
export interface Slice extends Point {
  angle: number
  radius: number
}

/** A point beside the middle of a slice: -1 is the upper edge, 1 the lower one. */
export const beside = (slice: Slice, across: number): Point => ({
  x: slice.x - Math.sin(slice.angle) * across * slice.radius,
  y: slice.y + Math.cos(slice.angle) * across * slice.radius,
})

const PRINT_FONT = 'bold 10px "Courier New", Courier, monospace'
/** Width and height of a letter at that size. */
const LETTER = 6
const LETTER_HEIGHT = 8
/** How many slices a letter takes. */
const PITCH = 1.5
/** How far the finished roll is turned: this decides which rows of print are in front, clear of the seam. */
const RESTING = 2.2

/**
 * Creases, stains and print on rolled paper, around the curve of it. Call it clipped to the paper.
 * `turn` says how far each slice is turned, in radians.
 */
export function drawPaperMarks(ink: Ink, { print, worn, shade }: Paper, slices: Slice[], turn: (slice: number) => number = () => RESTING) {
  const { ctx } = ink
  /** Where something on the paper is seen, or null when it is round the back. */
  const facing = (slice: number, around: number) => {
    const angle = turn(slice) + around * Math.PI * 2
    const front = Math.sin(angle)
    return front > 0.15 ? { across: -Math.cos(angle), front } : null
  }

  if (worn === 'stained')
    for (let i = 0; i < 12; i++) {
      const at = Math.floor(noise(i + 5) * slices.length)
      const seen = facing(at, noise(i + 40))
      const slice = slices[at]
      if (!seen || !slice) continue
      const spot = beside(slice, seen.across)
      const size = slice.radius * (0.3 + noise(i + 70) * 0.5)
      ctx.globalAlpha = 0.4
      ink.shape(() => ctx.ellipse(spot.x, spot.y, size * 1.3, size * seen.front, slice.angle, 0, 7), shade, 0)
      ctx.globalAlpha = 1
    }
  if (worn === 'creased')
    for (let i = 0; i < 26; i++) {
      const at = Math.floor(noise(i + 11) * (slices.length - 5))
      const from = slices[at]
      const to = slices[at + 2 + (i % 3)]
      const seen = facing(at, noise(i + 90))
      if (!from || !to || !seen) continue
      ink.line([beside(from, seen.across), beside(to, clamp(seen.across + noise(i + 130) * 1.6 - 0.8, -0.95, 0.95))], 1.7 * ink.unit, shade)
    }

  ctx.save()
  ctx.font = PRINT_FONT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = print.colour
  print.rolled.forEach((row, line) => {
    for (let letter = 0; letter < row.length; letter++) {
      const at = 1.5 + letter * PITCH
      const slice = slices[Math.floor(at)]
      const next = slices[Math.floor(at) + 1]
      if (!slice || !next) return
      const seen = row[letter] !== ' ' && facing(at, line / print.rolled.length)
      if (!seen) continue
      const spot = beside({ ...slice, x: mix(slice.x, next.x, at % 1), y: mix(slice.y, next.y, at % 1) }, seen.across)
      const width = Math.hypot(next.x - slice.x, next.y - slice.y) * PITCH
      // As high as it is wide, unless the cigarette is too thin for that.
      const height = Math.min(width * 1.5, ((Math.PI * 2) / print.rolled.length) * slice.radius * 0.85) * seen.front
      ctx.save()
      ctx.translate(spot.x, spot.y)
      ctx.rotate(slice.angle)
      ctx.scale(width / LETTER, height / LETTER_HEIGHT)
      ctx.fillText(row[letter]!, 0, 0)
      ctx.restore()
    }
  })
  ctx.restore()
}

/**
 * The same on a flat sheet. `at` gives the place on screen of a spot on the sheet, both ways from 0
 * to 1, and `letter` is how high the print is, as a part of the depth. Call it clipped to the sheet.
 */
export function drawSheetMarks(ink: Ink, { print, worn, shade }: Paper, at: (across: number, down: number) => Point, letter = 0.1) {
  const { ctx } = ink
  if (worn === 'stained')
    for (let i = 0; i < 7; i++) {
      const spot = at(noise(i + 5), noise(i + 40))
      const right = at(noise(i + 5) + 0.03 + noise(i + 70) * 0.06, noise(i + 40))
      const size = right.x - spot.x
      ctx.globalAlpha = 0.3
      ink.shape(() => ctx.ellipse(spot.x, spot.y, size, size * 0.7, 0, 0, 7), shade, 0)
      ctx.globalAlpha = 1
    }
  if (worn === 'creased')
    for (let i = 0; i < 16; i++) {
      const [x, y] = [noise(i + 11), noise(i + 90)]
      const bend = at(x + noise(i + 130) * 0.2 - 0.1, y + 0.12)
      ink.line([at(x, y), bend, at(x + noise(i + 160) * 0.4 - 0.2, y + 0.2 + noise(i + 190) * 0.1)], 1.7 * ink.unit, shade)
    }

  ctx.save()
  ctx.font = PRINT_FONT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = print.colour
  const longest = Math.max(...print.sheet.map((row) => row.length))
  print.sheet.forEach((row, line) => {
    const down = (line + 0.8) / (print.sheet.length + 0.6)
    const middle = at(0.5, down)
    const width = (at(1, down).x - at(0, down).x) * 0.92
    const height = at(0.5, down + letter / 2).y - at(0.5, down - letter / 2).y
    ctx.save()
    ctx.translate(middle.x, middle.y)
    ctx.scale(width / (Math.max(longest, 22) * LETTER), height / LETTER_HEIGHT)
    ctx.fillText(row, 0, 0)
    ctx.restore()
  })
  ctx.restore()
}
