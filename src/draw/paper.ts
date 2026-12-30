import { SLICES } from '../cigarette'
import { mix, noise, type Point } from '../maths'
import type { Paper, Picture } from '../supplies'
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
/** How high the print on a flat sheet is, as a part of its depth. */
const LETTER_DEPTH = 0.1
/** How many slices a letter takes. */
const PITCH = 1.5
/** How far the finished roll is turned: this decides which rows of print are in front, clear of the seam. */
const RESTING = 2.2

/** An unreadable word: strokes along x from 0 to 1, mostly up to 1 high either way. */
function scribble(seed: number, strokes: number): Point[] {
  const word: Point[] = []
  let x = 0
  for (let stroke = 0; stroke < strokes; stroke++) {
    const wide = 0.35 + noise(seed + stroke) * 1.3
    // It starts full of hope, with a tall letter now and then, and runs out into a line.
    const high = (0.25 + noise(seed + stroke + 20) * 0.5) * mix(1.2, 0.35, stroke / strokes) * (stroke % 3 ? 1 : 1.9)
    for (let i = 0; i < 9; i++) {
      const turn = (i / 9) * Math.PI * 2
      const y = -high * Math.cos(turn + 0.5)
      // Slanted, and some of it loops.
      word.push({ x: x + (i / 9) * wide + noise(seed + stroke + 40) * 0.6 * Math.sin(turn) - y * 0.35, y })
    }
    x += wide
  }
  word.push({ x: x + 1.4, y: -0.15 })
  const [from, long] = [word[0]!.x, x + 1.4 - word[0]!.x]
  return word.map((point) => ({ x: (point.x - from) / long, y: point.y }))
}

const FORM_FONT = 'italic bold 10px Georgia, "Times New Roman", serif'
/** The handwriting on the flat form: where each word starts, how wide it is and how high. */
const WORDS = [
  { word: scribble(3, 7), across: 0.3, down: 0.34, wide: 0.42, high: 0.085 },
  { word: scribble(47, 11), across: 0.13, down: 0.56, wide: 0.66, high: 0.07 },
  { word: scribble(80, 5), across: 0.55, down: 0.82, wide: 0.36, high: 0.1 },
]
/** The same around the roll: the slice it starts at, its length in slices, and where around the paper it is. */
const ROLLED_WORDS = [
  { word: scribble(3, 9), from: 19, long: 26, around: 0.9 },
  { word: scribble(47, 11), from: 11, long: 34, around: 0.4 },
]

const images = new Map<string, HTMLImageElement>()

/** The image in a file, which may still be loading. One that failed is tried again the next time. */
export function imageOf({ file }: Picture) {
  const known = images.get(file)
  if (known) return known
  const image = new Image()
  image.addEventListener('error', () => setTimeout(() => images.delete(file), 1000), { once: true })
  image.src = file
  images.set(file, image)
  return image
}

/** The same, or null until it can be drawn. */
export function pictureOf(picture: Picture) {
  const image = imageOf(picture)
  return image.complete && image.naturalWidth ? image : null
}

/** How many strips a picture is cut into on a flat sheet, to follow its shape. */
const STRIPS = 40

/** A picture on a flat sheet, seen at a slant: each strip is as wide as the sheet is there. */
function drawFlatPicture({ ctx }: Ink, picture: Picture, at: (across: number, down: number) => Point) {
  const image = pictureOf(picture)
  if (!image) return
  const { left, top, width, height } = picture.part
  const [wide, high] = [image.naturalWidth, image.naturalHeight]
  for (let i = 0; i < STRIPS; i++) {
    const [from, to] = [at(0, i / STRIPS), at(1, (i + 1) / STRIPS)]
    // A little too high, so that nothing shows between two strips.
    ctx.drawImage(image, left * wide, (top + (i / STRIPS) * height) * high, width * wide, (height / STRIPS) * high, from.x, from.y, to.x - from.x, to.y - from.y + 0.7)
  }
}

/** A picture bent around a roll: how many ways the roll can be turned, and the size of one slice of it, in pixels. */
const BENT = { turns: 48, wide: 8, high: 48 }
const bent = new Map<string, { sheet: HTMLCanvasElement; done: Set<number> }>()

/**
 * The front of a roll with a picture around it, seen flat, once for each way it can be turned and all
 * below each other. Bending it takes long, so each is drawn only when it is first needed, and kept.
 */
function bentPicture(picture: Picture, image: HTMLImageElement, turn: number) {
  let known = bent.get(picture.file)
  if (!known) {
    const sheet = Object.assign(document.createElement('canvas'), { width: SLICES * BENT.wide, height: BENT.turns * BENT.high })
    known = { sheet, done: new Set() }
    bent.set(picture.file, known)
  }
  const { sheet, done } = known
  if (done.has(turn)) return sheet
  done.add(turn)
  const ctx = sheet.getContext('2d')!
  const { left, top, width, height } = picture.part
  const [wide, high] = [image.naturalWidth, image.naturalHeight]
  for (let row = 0; row < BENT.high; row++) {
    const angle = Math.acos(1 - (2 * (row + 0.5)) / BENT.high)
    const around = (((angle / (Math.PI * 2) - turn / BENT.turns) % 1) + 1) % 1
    // Not beyond the last row of the part that is on the paper.
    const from = Math.min((top + around * height) * high, (top + height) * high - 1)
    ctx.drawImage(image, left * wide, from, width * wide, 1, 0, turn * BENT.high + row, sheet.width, 1)
  }
  return sheet
}

/**
 * The same around a roll. Call it clipped to the paper, before the shading. `turn` says how far each slice is
 * turned, in radians. Without it the `front` of the picture faces the player.
 */
export function drawRolledPicture({ ctx }: Ink, { picture }: Paper, slices: Slice[], turn?: (slice: number) => number) {
  const image = picture && pictureOf(picture)
  if (!image || slices.length < 2) return
  /** Pieces as long as this many slices are enough to follow every bend. */
  const run = 3
  const [first, second] = [slices[0]!, slices[1]!]
  const usual = Math.hypot(second.x - first.x, second.y - first.y)
  for (let i = 0; i < slices.length - 1; i += run) {
    const [slice, next] = [slices[i]!, slices[Math.min(i + run, slices.length - 1)]!]
    const long = Math.hypot(next.x - slice.x, next.y - slice.y)
    // As much of the picture as it is long, because the last one ends where it burns.
    const part = Math.min(long / usual, SLICES - i)
    const radius = Math.max(slice.radius, next.radius)
    const turned = turn ? turn(i) / (Math.PI * 2) : 0.25 - picture.front
    const way = ((Math.round(turned * BENT.turns) % BENT.turns) + BENT.turns) % BENT.turns
    const sheet = bentPicture(picture, image, way)
    ctx.save()
    ctx.translate(slice.x, slice.y)
    ctx.rotate(Math.atan2(next.y - slice.y, next.x - slice.x))
    ctx.drawImage(sheet, i * BENT.wide, way * BENT.high, part * BENT.wide, BENT.high, 0, -radius, long + 0.7, 2 * radius)
    ctx.restore()
  }
}

/**
 * Print and handwriting on rolled paper, around the curve of it. Call it clipped to the paper.
 * `turn` says how far each slice is turned, in radians.
 */
export function drawPaperMarks(ink: Ink, { print, scribble: pen }: Paper, slices: Slice[], turn: (slice: number) => number = () => RESTING) {
  const { ctx } = ink
  /** Where something on the paper is seen, or null when it is round the back. */
  const facing = (slice: number, around: number) => {
    const angle = turn(slice) + around * Math.PI * 2
    const front = Math.sin(angle)
    return front > 0.15 ? { across: -Math.cos(angle), front } : null
  }

  if (pen) {
    /** Draws a line around the roll, as far as it is in front. */
    const follow = (points: { slice: number; around: number }[], width: number, colour: string) => {
      let run: Point[] = []
      for (const point of [...points, null]) {
        const slice = point && slices[Math.floor(point.slice)]
        const seen = slice && facing(point.slice, point.around)
        if (seen) {
          const next = slices[Math.floor(point.slice) + 1] ?? slice
          const t = point.slice % 1
          run.push(beside({ ...slice, x: mix(slice.x, next.x, t), y: mix(slice.y, next.y, t) }, seen.across))
        } else {
          if (run.length > 1) ink.line(run, width, colour)
          run = []
        }
      }
    }
    const thick = (slices[slices.length >> 1] ?? slices[0]!).radius
    for (const around of [0.03, 0.28, 0.53, 0.78]) follow(slices.map((_, slice) => ({ slice, around })), thick * 0.09, print.colour)
    // "Rp." at the start, as large as fits.
    ;[...'Rp.'].forEach((letter, i) => {
      const at = 11 + i * 2.4
      const slice = slices[Math.floor(at)]
      const next = slices[Math.floor(at) + 1]
      const seen = slice && next && facing(at, 0.9)
      if (!seen) return
      ink.inside(beside(slice, seen.across), slice.angle, () => {
        ctx.scale((Math.hypot(next.x - slice.x, next.y - slice.y) * 3.4) / 10, (slice.radius * 1.5 * seen.front) / 10)
        ctx.font = FORM_FONT
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = print.colour
        ctx.fillText(letter, 0, 0)
      })
    })
    for (const { word, from, long, around } of ROLLED_WORDS)
      follow(word.map(({ x, y }) => ({ slice: from + x * long, around: around + y * 0.12 })), thick * 0.17, pen)
  }

  ctx.save()
  ctx.font = PRINT_FONT
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = print.colour
  // Only a watermark, as on a real one.
  ctx.globalAlpha = 0.45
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
 * to 1. Call it clipped to the sheet.
 */
export function drawSheetMarks(ink: Ink, { print, scribble: pen, picture }: Paper, at: (across: number, down: number) => Point) {
  const { ctx } = ink
  if (picture) drawFlatPicture(ink, picture, at)
  if (pen) {
    const wide = (down: number) => at(1, down).x - at(0, down).x
    for (const down of [0.17, 0.45, 0.67, 0.93]) ink.line([at(down > 0.9 ? 0.5 : 0.08, down), at(0.92, down)], wide(down) * 0.006, print.colour)
    const middle = at(0.18, 0.33)
    ctx.save()
    ctx.translate(middle.x, middle.y)
    ctx.scale((wide(0.33) * 0.13) / 10, (at(0.5, 0.45).y - at(0.5, 0.2).y) / 10)
    ctx.font = FORM_FONT
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = print.colour
    ctx.fillText('Rp.', 0, 0)
    ctx.restore()
    for (const { word, across, down, wide: long, high } of WORDS)
      ink.line(word.map(({ x, y }) => at(across + x * long, down + y * high)), wide(down) * 0.012, pen)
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
    const height = at(0.5, down + LETTER_DEPTH / 2).y - at(0.5, down - LETTER_DEPTH / 2).y
    ctx.save()
    ctx.translate(middle.x, middle.y)
    ctx.scale(width / (Math.max(longest, 22) * LETTER), height / LETTER_HEIGHT)
    ctx.fillText(row, 0, 0)
    ctx.restore()
  })
  ctx.restore()
}

const SERIF = 'Georgia, "Times New Roman", serif'

/** The lines on a Primus packet. `at` gives the place on screen of a spot on it, both ways from 0 to 1. */
export function drawPrimusLines(ink: Ink, at: (across: number, down: number) => Point) {
  const wide = at(1, 0.5).x - at(0, 0.5).x
  for (let i = 1; i < 10; i++) ink.line([at(0.015, i / 10), at(0.985, i / 10)], wide * 0.004, '#dfd2b9')
  for (const across of [0.045, 0.08, 0.92, 0.955]) ink.line([at(across, 0.05), at(across, 0.95)], wide * 0.013, '#e9b765')
}

/** The picture in the middle of a Primus packet, around the origin: an oval with leaves, a "1" and a ribbon. `high` is the height of the packet. */
export function drawPrimusFront(ink: Ink, { name, small, ink: dark }: Paper['packet'], high: number) {
  const { ctx } = ink
  const scaled = (corners: (readonly [number, number])[]) => corners.map(([x, y]) => ({ x: x * high, y: y * high }))
  ink.shape(() => ctx.ellipse(0, -0.05 * high, 0.82 * high, 0.41 * high, 0, 0, 7), '#e6a044', 1.4)
  for (const side of [-1, 1])
    ink.inside({ x: side * 0.4 * high, y: -0.12 * high }, side * -0.45, () => {
      const long = 0.33 * high
      ink.shape(
        () => {
          ctx.moveTo(-long, 0)
          ctx.quadraticCurveTo(0, -0.8 * long, long, 0)
          ctx.quadraticCurveTo(0, 0.8 * long, -long, 0)
        },
        '#d08a30',
        0,
      )
      const veins = 0.02 * high
      ink.line([{ x: -long, y: 0 }, { x: long, y: 0 }], veins, '#b06f22')
      for (const x of [-0.4, 0, 0.4]) ink.line([{ x: (x + side * 0.3) * long, y: -0.28 * long }, { x: x * long, y: 0 }, { x: (x + side * 0.3) * long, y: 0.28 * long }], veins, '#b06f22')
    })
  const one = scaled([[-0.17, -0.29], [0.02, -0.42], [0.1, -0.42], [0.1, 0.1], [0.18, 0.1], [0.18, 0.2], [-0.18, 0.2], [-0.18, 0.1], [-0.07, 0.1], [-0.07, -0.24], [-0.17, -0.2]])
  ink.line([...one, one[0]!], 0.07 * high, dark)
  ink.polygon(one, '#fffaf0', 0)
  const red = '#b5202c'
  for (const side of [-1, 1]) ink.polygon(scaled([[side * 0.7, 0.13], [side * 1.02, 0.13], [side * 0.93, 0.255], [side * 1.02, 0.38], [side * 0.7, 0.38]]), '#8c1721', 1.4)
  ink.polygon(scaled([[-0.82, 0.03], [0.82, 0.03], [0.82, 0.31], [-0.82, 0.31]]), red, 1.4)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#fffaf0'
  ctx.font = `bold ${0.3 * high}px ${SERIF}`
  ctx.fillText(name ?? '', 0, 0.18 * high, 1.5 * high)
  // Too small to read, it would only be dirt.
  if (!small || high < 40) return
  ctx.fillStyle = dark
  ctx.font = `${0.11 * high}px ${SERIF}`
  ctx.fillText(small, 0, 0.43 * high, 1.3 * high)
}
