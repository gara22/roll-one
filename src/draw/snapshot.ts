import type { Character } from '../character'
import { type Cigarette, SLICES } from '../cigarette'
import { noise, type Point } from '../maths'
import type { Scenery } from '../places/place'
import type { Supplies } from '../supplies'
import type { Verdict } from '../verdict/verdict'
import type { Placement } from '../view'
import { drawPicture, LAYERS, type Layers } from './backdrop'
import { type CigarettePlacement, drawCigarette, traceCigarette, FILTER_OUT, sticksOut } from './cigarette'
import { drawStandingGlass } from './glass'
import { drawFingers, drawThumb } from './hands'
import { INK, type Ink } from './ink'

/** Everything in the snapshot that differs from one cigarette to the next. */
export interface Shot {
  cigarette: Cigarette
  supplies: Supplies
  character: Character
  verdict: Verdict
  /** Beers drunk so far. Each one is an empty glass on the table. */
  beers: number
}

/** The size of the whole picture, in pixels. All other numbers here are pixels too. */
export const SIZE = { width: 1080, height: 1350 }
export const HANDWRITING = 'Caveat'
const PRINTED = 'Titan One'
const PEN = '#23305c'

/** The instant photo, around the middle of the picture, and the square with the picture in it. */
const CARD = { left: -485, top: -620, width: 970, height: 1240, tilt: -0.035 }
const PHOTO = { left: -435, top: -570, size: 870 }
/** How the table lies under the card, and how the Place is seen in the photo. */
const TABLE: Placement = { x: SIZE.width / 2, y: 0, scale: 2.1 }
const PLACE: Placement = { x: PHOTO.size / 2, y: 868, scale: 1.6 }

/** The cigarette is made to fit in here, however much it sags. */
const ROOM = { left: 205, right: 822, top: 90, bottom: 520, middle: 300, scale: 2.6 }
const ANGLE = -0.14
/** Which slice the fingers hold. */
const HOLD = 11

/** Where the empty glasses stand: clear of the hand. The spacing is in units of the glass. */
const GLASSES = { left: 300, right: 850, back: 645, front: 838, apart: 80, behind: 42, scale: 1.35 }
/** More than this would only be a grey mass. */
const MOST_GLASSES = 160

/** Widest line on the card, and where the lines of text go. */
const LINE = 880
const TITLE = { y: 424, size: 128 }
const COMMENT = { size: 62, smallest: 50, ofTwo: 57, y: 506, apart: 0.88 }

/** Everything that stays the same as long as the player does not go anywhere else, in steps that are each quick to draw. */
export function sceneSteps(ink: Ink, place: Scenery, layers: Layers): (() => void)[] {
  const { ctx } = ink
  return [
    () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = place.colour
      ctx.fillRect(0, 0, SIZE.width, SIZE.height)
      drawPicture(ctx, layers.near, TABLE)
      onCard(ink, () => {
        ctx.fillStyle = 'rgba(43, 15, 10, 0.35)'
        ctx.fillRect(CARD.left + 15, CARD.top + 20, CARD.width, CARD.height)
        ink.shape(() => ctx.rect(CARD.left, CARD.top, CARD.width, CARD.height), '#fffdf4', 6)
        ctx.fillStyle = place.colour
        ctx.fillRect(PHOTO.left, PHOTO.top, PHOTO.size, PHOTO.size)
      })
    },
    ...LAYERS.map((layer) => () => inPhoto(ink, () => drawPicture(ctx, layers[layer], PLACE))),
  ]
}

/** Draws the snapshot of a finished cigarette on top of the scene from `sceneSteps`, also in quick steps. */
export function snapshotSteps(ink: Ink, scene: CanvasImageSource, shot: Shot): (() => void)[] {
  const { ctx } = ink
  return [
    () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(scene, 0, 0)
      inPhoto(ink, () => drawGlasses(ink, shot.beers))
    },
    () => inPhoto(ink, () => drawHeldUp(ink, shot)),
    () => {
      inPhoto(ink, () => drawFlash(ink))
      onCard(ink, () => {
        ctx.lineWidth = 5
        ctx.strokeStyle = INK
        ctx.strokeRect(PHOTO.left, PHOTO.top, PHOTO.size, PHOTO.size)
        write(ink, shot.verdict)
      })
    },
  ]
}

/** Draws with 0, 0 in the middle of the card, tilted like it. */
function onCard(ink: Ink, draw: () => void) {
  ink.begin(1, 0)
  ink.inside({ x: SIZE.width / 2, y: SIZE.height / 2 }, CARD.tilt, draw)
}

/** Draws in the photo, with 0, 0 in its corner. */
function inPhoto(ink: Ink, draw: () => void) {
  const { ctx } = ink
  onCard(ink, () => {
    ctx.beginPath()
    ctx.rect(PHOTO.left, PHOTO.top, PHOTO.size, PHOTO.size)
    ctx.clip()
    ctx.translate(PHOTO.left, PHOTO.top)
    draw()
  })
}

function drawGlasses(ink: Ink, beers: number) {
  const count = Math.min(beers, MOST_GLASSES)
  const { left, right, back, front, apart, behind } = GLASSES
  // As large as they can be with room for all of them.
  let columns = 4
  const sized = () => Math.min(GLASSES.scale, (right - left) / (columns * apart))
  while ((Math.ceil(count / columns) - 1) * behind * sized() > front - back) columns++
  const scale = sized()
  const rows = Math.ceil(count / columns)
  const middle = (back + front) / 2
  ink.unit = scale
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / columns)
    const inRow = Math.min(columns, count - row * columns)
    drawStandingGlass(
      ink,
      {
        // Nobody puts them down in a perfect line.
        x: (left + right) / 2 + (((i % columns) - (inRow - 1) / 2) * apart - 10 + noise(i + 3) * 14 - 7) * scale,
        y: middle + 45 * scale + ((row - (rows - 1) / 2) * behind + noise(i + 50) * 12 - 6) * scale,
        scale,
      },
      { level: 0, foam: 0, ash: 0 },
    )
  }
}

/** The cigarette in the Character's hand. */
function drawHeldUp(ink: Ink, { cigarette, supplies, character }: Shot) {
  const placement = fit(cigarette)
  const { scale } = placement
  ink.unit = scale * 0.8
  const tip: Point = traceCigarette(cigarette, placement)[Math.round(HOLD)]!
  const hand = { side: -1 as const, tip, size: 105 * scale, floor: PHOTO.size }
  drawFingers(ink, character.hands, hand, 'grip')
  drawCigarette(ink, cigarette, placement, supplies, 1.1)
  drawThumb(ink, character.hands, hand)
}

/** Finds out how large the cigarette can be and where it goes. */
function fit(cigarette: Cigarette): CigarettePlacement {
  const spine = traceCigarette(cigarette, { at: { x: 0, y: 0 }, scale: 1, angle: ANGLE })
  // A crooked filter sticks out of one end, and strands out of the other.
  const left = sticksOut(cigarette) ? FILTER_OUT : 0
  const right = Math.max(...spine.map(({ x, radius }, i) => x + (i > SLICES / 2 ? radius : 0))) + 12
  const top = Math.min(...spine.map(({ y, radius }) => y - radius))
  const bottom = Math.max(...spine.map(({ y, radius }) => y + radius))
  const scale = Math.min(ROOM.scale, (ROOM.right - ROOM.left) / (left + right), (ROOM.bottom - ROOM.top) / (bottom - top))
  // In the middle, unless it is too high for that.
  const half = ((bottom - top) / 2) * scale
  const middle = Math.min(Math.max(ROOM.middle, ROOM.top + half), ROOM.bottom - half)
  return { at: { x: ROOM.left + left * scale, y: middle - ((top + bottom) / 2) * scale }, scale, angle: ANGLE }
}

/** Bright in the middle and dark in the corners. */
function drawFlash({ ctx }: Ink) {
  const { size } = PHOTO
  const flash = ctx.createRadialGradient(size / 2, size / 2, 150, size / 2, size / 2, 640)
  flash.addColorStop(0, 'rgba(255, 250, 225, 0.2)')
  flash.addColorStop(1, 'rgba(43, 15, 30, 0.5)')
  ctx.fillStyle = flash
  ctx.fillRect(0, 0, size, size)
}

/** The title, the comment and who said it, by hand, and the name of the game in print. */
function write({ ctx }: Ink, { title, comment, character }: Verdict) {
  /** Makes the letters `most` high, or as high as fits the width. Returns that height. */
  const use = (lines: string[], most: number) => {
    ctx.font = `700 ${most}px ${HANDWRITING}, cursive`
    const size = Math.min(most, (most * LINE) / Math.max(...lines.map((line) => ctx.measureText(line).width)))
    ctx.font = `700 ${size}px ${HANDWRITING}, cursive`
    return size
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = PEN
  use([title], TITLE.size)
  ctx.fillText(title, 0, TITLE.y)

  // The name stays in one piece.
  const said = `„${comment}” –\u00a0${character.replaceAll(' ', '\u00a0')}`
  let lines = [said]
  let size = use(lines, COMMENT.size)
  if (size < COMMENT.smallest) {
    lines = inTwo(said, (line) => ctx.measureText(line).width)
    size = use(lines, COMMENT.ofTwo)
  }
  lines.forEach((line, i) => ctx.fillText(line, 0, COMMENT.y + (i - (lines.length - 1) * 0.25) * COMMENT.apart * size))

  ctx.textAlign = 'right'
  ctx.fillStyle = '#a63a22'
  ctx.font = `400 34px "${PRINTED}", system-ui, sans-serif`
  ctx.fillText(import.meta.env.VITE_GAME_NAME, CARD.left + CARD.width - 28, CARD.top + CARD.height - 24)
}

/** Breaks a text at the space that makes its longer half shortest. */
function inTwo(text: string, width: (line: string) => number) {
  const words = text.split(' ')
  const ways = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  const longer = (lines: string[]) => Math.max(...lines.map(width))
  return ways.reduce((best, way) => (longer(way) < longer(best) ? way : best), ways[0] ?? [text])
}
