import { noise, type Point } from '../maths'
import type { Filter, Lighter, Paper, Picture, Tekero, Tobacco } from '../supplies'
import { drawFilterShape } from './cigarette'
import { drawPointing } from './hands'
import type { Ink } from './ink'
import type { HandLook } from '../character'
import { drawPrimusFront, drawPrimusLines, drawSheetMarks, pictureOf } from './paper'

/*
 * The items as they lie in the Bag. Each is drawn around the origin, within 50 units each way; `u` is
 * pixels per unit.
 */

type Corners = [x: number, y: number][]
const points = (corners: Corners, u: number): Point[] => corners.map(([x, y]) => ({ x: x * u, y: y * u }))

function label(ink: Ink, text: string, x: number, y: number, size: number, widest: number, colour: string) {
  const { ctx } = ink
  ctx.font = `${size}px "Titan One", system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = colour
  ctx.fillText(text, x, y, widest)
}

/** A few stickers on top of each other, with all of the picture on the first one. */
function drawStickers(ink: Ink, paper: Paper, picture: Picture, u: number) {
  const { ctx } = ink
  const image = pictureOf(picture)
  const shape = image ? image.naturalWidth / image.naturalHeight : 1
  const [wide, high] = [84 * Math.min(1, shape) * u, 84 * Math.min(1, 1 / shape) * u]
  const edge = 3 * u
  for (const angle of [0.16, -0.12, -0.03])
    ink.inside({ x: 0, y: 0 }, angle, () => {
      ink.shape(() => ctx.roundRect(-wide / 2 - edge, -high / 2 - edge, wide + 2 * edge, high + 2 * edge, 3 * u), paper.packet.colour, 2.6)
      ink.shape(() => ctx.rect(-wide / 2, -high / 2, wide, high), paper.sheet, 0)
      if (image) ctx.drawImage(image, -wide / 2, -high / 2, wide, high)
    })
}

export function drawPaperItem(ink: Ink, paper: Paper, u: number) {
  const { ctx } = ink
  const { packet, picture } = paper
  if (picture) return drawStickers(ink, paper, picture, u)
  if (paper.art === 'packet')
    return ink.inside({ x: 0, y: 0 }, -0.1, () => {
      const sheet = points([[-38, 6], [38, 6], [38, 35], [-38, 35]], u)
      ink.polygon(sheet, paper.sheet, 2.6)
      ink.line(points([[-34, 30], [34, 30]], u), 3 * u, paper.glue)
      ink.shape(() => ctx.roundRect(-46 * u, -28 * u, 92 * u, 46 * u, 4 * u), packet.side, 3)
      ink.shape(() => ctx.roundRect(-46 * u, -32 * u, 92 * u, 44 * u, 4 * u), packet.colour, 3)
      if (packet.front) {
        drawPrimusLines(ink, (across, down) => ({ x: (-46 + across * 92) * u, y: (-32 + down * 44) * u }))
        return ink.inside({ x: 0, y: -10 * u }, 0, () => drawPrimusFront(ink, packet, 44 * u))
      }
      label(ink, packet.name ?? '', 0, (packet.small ? -14 : -9) * u, 25 * u, 82 * u, packet.ink)
      if (packet.small) label(ink, packet.small, 0, 4 * u, 9 * u, 84 * u, packet.ink)
    })
  ink.inside({ x: 0, y: 0 }, -0.06, () => {
    // A stack of sheets, glued together at the top.
    for (const down of [7, 3.5]) ink.polygon(points([[-37, -38], [37, -38], [37, 38 + down], [-37, 38 + down]], u), packet.side, 1.6)
    const outline = points([[-37, -38], [37, -38], [37, 30], [28, 38], [-37, 38]], u)
    ink.polygon(outline, paper.sheet, 2.6)
    ctx.save()
    ctx.beginPath()
    for (const point of outline) ctx.lineTo(point.x, point.y)
    ctx.clip()
    drawSheetMarks(ink, paper, (across, down) => ({ x: (-37 + across * 74) * u, y: (-33 + down * 71) * u }))
    ctx.restore()
    // One corner curls up.
    ink.polygon(points([[37, 30], [27, 28], [28, 38]], u), paper.shade, 2.4)
    ink.shape(() => ctx.roundRect(-40 * u, -44 * u, 80 * u, 14 * u, 3 * u), packet.colour, 3)
  })
}

export function drawFilterItem(ink: Ink, filter: Filter, u: number) {
  const { ctx } = ink
  const one = (x: number, y: number, angle: number, size: number) =>
    ink.inside({ x: x * u, y: y * u }, angle, () => drawFilterShape(ink, filter, size * u))
  if (filter.art === 'slim') {
    const { box } = filter
    ink.inside({ x: 0, y: -14 * u }, -0.08, () => {
      ink.shape(() => ctx.roundRect(-44 * u, -20 * u, 88 * u, 40 * u, 4 * u), box?.colour ?? filter.body, 3)
      if (!box) return
      ink.shape(() => ctx.rect(-44 * u, 9 * u, 88 * u, 6 * u), box.band, 0)
      label(ink, box.label, 0, -4 * u, 17 * u, 78 * u, box.ink)
    })
    one(-22, 23, 0.25, 1.15)
    one(4, 34, -0.15, 1.15)
    one(26, 20, -0.4, 1.15)
  } else
    ink.inside({ x: 6 * u, y: 0 }, -0.25, () => {
      // The strap that held it to a bicycle.
      ink.limb(points([[8, 12], [6, 30], [16, 38], [26, 29], [23, 12]], u), 5 * u, filter.body)
      drawFilterShape(ink, filter, 2.1 * u, 9)
    })
}

/** "No filter, thank you": the outline of one, crossed out. */
export function drawNoFilter(ink: Ink, u: number) {
  const { ctx } = ink
  ink.inside({ x: 0, y: 0 }, -0.3, () => {
    ctx.setLineDash([6 * u, 6 * u])
    ink.shape(() => ctx.roundRect(-40 * u, -18 * u, 80 * u, 36 * u, 8 * u), 'rgba(255, 248, 234, 0.35)', 3)
    ctx.setLineDash([])
  })
  ink.limb(points([[-26, -28], [26, 28]], u), 6 * u, '#d23b2a')
}

/** A heap of strands around a point. */
function heap(ink: Ink, { strands, length }: Tobacco, u: number, x: number, y: number, wide: number, high: number, count: number) {
  for (let i = 0; i < count; i++) {
    const out = Math.sqrt(noise(i + 3))
    const turn = noise(i + 60) * 7
    ink.strand((x + Math.cos(turn) * out * wide) * u, (y + Math.sin(turn) * out * high) * u, noise(i + 120) * 3.2, 15 * length * u, strands[i % strands.length]!, 2.6 * u)
  }
}

function drawCamel(ink: Ink, x: number, y: number, size: number, colour: string) {
  ink.inside({ x, y }, 0, () => {
    // Standing, looking to the left.
    const body: Corners = [
      [-1.15, -0.62], [-1.1, -0.85], [-0.85, -0.95], [-0.68, -0.8], [-0.62, -0.35], [-0.42, -0.25], [-0.2, -0.75], [0.02, -0.72],
      [0.2, -0.32], [0.42, -0.72], [0.64, -0.7], [0.85, -0.2], [0.95, 0.35], [0.84, 0.32], [0.78, 0.1], [0.74, 1], [0.58, 1],
      [0.52, 0.25], [-0.2, 0.28], [-0.25, 1], [-0.42, 1], [-0.46, 0.2], [-0.72, 0.02], [-0.88, -0.52],
    ]
    ink.polygon(points(body, size), colour, 0)
  })
}

export function drawTobaccoItem(ink: Ink, tobacco: Tobacco, u: number) {
  const { ctx } = ink
  const { pack } = tobacco
  ink.inside({ x: 0, y: 0 }, -0.05, () => {
    ink.shape(() => ctx.roundRect(-42 * u, -42 * u, 84 * u, 44 * u, 9 * u), pack.flap, 3)
    heap(ink, tobacco, u, 0, -17, 31, 13, 80)
    ink.shape(() => ctx.roundRect(-44 * u, -14 * u, 88 * u, 52 * u, 6 * u), pack.colour, 3)
    if (pack.emblem === 'camel') {
      drawCamel(ink, 0, 4 * u, 12 * u, pack.ink)
      return label(ink, pack.label, 0, 25 * u, 16 * u, 74 * u, pack.ink)
    }
    const words = pack.label.split(' ')
    words.forEach((word, i) => label(ink, word, 0, (words.length > 1 ? 4 + i * 16 : 13) * u, 15 * u, 70 * u, pack.ink))
  })
}

/** The face of a cat that does not exist, about 2 wide around the origin before `size`. */
function drawCat(ink: Ink, size: number) {
  const { ctx } = ink
  const fur = '#f2a045'
  ink.polygon(points([[-0.95, 0.1], [-0.95, -1.15], [-0.25, -0.7], [0.25, -0.7], [0.95, -1.15], [0.95, 0.1]], size), fur, 2)
  ink.shape(() => ctx.ellipse(0, 0, size, 0.8 * size, 0, 0, 7), fur, 2)
  ink.shape(() => ctx.rect(-0.8 * size, -0.4 * size, 1.6 * size, 0.4 * size), fur, 0)
  for (const x of [-0.42, 0.42]) {
    ink.shape(() => ctx.ellipse(x * size, -0.12 * size, 0.27 * size, 0.3 * size, 0, 0, 7), '#fffdf4', 1.2)
    // It squints.
    ink.shape(() => ctx.arc(x * 0.72 * size, -0.08 * size, 0.12 * size, 0, 7), '#2b0f0a', 0)
  }
  ink.shape(() => ctx.ellipse(0, 0.24 * size, 0.13 * size, 0.09 * size, 0, 0, 7), '#d4526a', 0)
  ink.line(points([[-0.32, 0.4], [-0.14, 0.5], [0, 0.34], [0.14, 0.5], [0.32, 0.4]], size), 0.09 * size, '#2b0f0a')
}

export function drawLighter(ink: Ink, { art, colour, writing = '', cat, gas }: Lighter, u: number) {
  const { ctx } = ink
  ink.inside({ x: 0, y: 0 }, 0.12, () => {
    if (art === 'fake zippo') {
      // The lid does not fit.
      ink.inside({ x: 3 * u, y: -31 * u }, 0.09, () => {
        ink.shape(() => ctx.roundRect(-24 * u, -15 * u, 48 * u, 29 * u, 6 * u), colour, 3)
        ink.line(points([[-15, -8], [-15, 7]], u), 4 * u, '#fbe9ae')
      })
      ink.shape(() => ctx.roundRect(-24 * u, -14 * u, 48 * u, 60 * u, 6 * u), colour, 3)
      // And the gold comes off.
      ink.polygon(points([[-22, 30], [-15, 27], [-10, 34], [-3, 36], [-4, 44], [-19, 44]], u), '#a9b0b2', 0)
      ink.polygon(points([[22, -11], [14, -10], [17, -4], [22, -2]], u), '#a9b0b2', 0)
      return ink.inside({ x: 0, y: 13 * u }, -0.13, () => label(ink, writing, 0, 0, 17 * u, 43 * u, '#5a3a10'))
    }
    ink.shape(() => ctx.roundRect(-14 * u, -46 * u, 26 * u, 24 * u, 4 * u), '#c9d0d4', 3)
    ink.shape(() => ctx.roundRect(0, -42 * u, 16 * u, 11 * u, 3 * u), '#d23b2a', 2.6)
    const tank = () => ctx.roundRect(-18 * u, -25 * u, 36 * u, 71 * u, 12 * u)
    ink.shape(tank, colour, gas === undefined ? 3 : 0)
    if (gas !== undefined) {
      // See-through: a thin tube, and what little is left at the bottom.
      ctx.save()
      ctx.beginPath()
      tank()
      ctx.clip()
      const level = 46 - 71 * gas
      ink.polygon(points([[-20, level - 2], [20, level + 5], [20, 50], [-20, 50]], u), 'rgba(255, 236, 190, 0.85)', 2)
      ink.line(points([[3, -25], [3, 42]], u), 2.5 * u, '#fff3e0')
      ctx.restore()
      ink.shape(tank, 'transparent', 3)
    }
    ink.line(points([[-11, -12], [-11, gas === undefined && !cat ? 30 : 4]], u), 4 * u, 'rgba(255, 255, 255, 0.55)')
    if (cat) ink.inside({ x: 0, y: 17 * u }, 0, () => drawCat(ink, 14.5 * u))
  })
}

/** The tekerő: two rollers in a metal frame. */
export function drawTekeroItem(ink: Ink, _: Tekero, u: number) {
  const { ctx } = ink
  ink.inside({ x: 0, y: 0 }, -0.08, () => {
    ink.polygon(points([[-44, 8], [44, 8], [48, 24], [-48, 24]], u), '#7b848b', 3)
    for (const y of [-11, 6]) {
      ink.shape(() => ctx.roundRect(-39 * u, (y - 11) * u, 78 * u, 22 * u, 5 * u), '#fbfdfe', 3)
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(-39 * u, (y - 11) * u, 78 * u, 22 * u, 5 * u)
      ctx.clip()
      for (const x of [-26, 0, 26]) ink.inside({ x: (x + (y < 0 ? 9 : 0)) * u, y: (y - 1) * u }, -0.4, () => label(ink, 'OCB', 0, 0, 11 * u, 26 * u, '#2ba0e2'))
      ctx.restore()
    }
    for (const side of [-1, 1]) ink.polygon(points([[side * 39, -26], [side * 47, -26], [side * 50, 26], [side * 40, 26]], u), '#b4bbc0', 3)
    ink.polygon(points([[-50, 20], [50, 20], [50, 29], [-50, 29]], u), '#a3abb1', 3)
  })
}

/** No tekerő: the player's own hand. */
export function drawByHand(ink: Ink, look: HandLook, u: number) {
  drawPointing(ink, look, { x: -22 * u, y: -34 * u }, 46 * u)
}
