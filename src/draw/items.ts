import { noise, type Point } from '../maths'
import type { Filter, Lighter, Paper, Tobacco } from '../supplies'
import { drawFilterShape } from './cigarette'
import type { Ink } from './ink'
import { drawPrimusFront, drawPrimusLines, drawSheetMarks } from './paper'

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

/** A sheet or a till receipt, clipped so that its marks stay on it. */
function paperPiece(ink: Ink, paper: Paper, outline: Point[], at: (across: number, down: number) => Point, letter: number) {
  const { ctx } = ink
  ink.polygon(outline, paper.sheet, 2.6)
  ctx.save()
  ctx.beginPath()
  for (const point of outline) ctx.lineTo(point.x, point.y)
  ctx.clip()
  drawSheetMarks(ink, paper, at, letter)
  ctx.restore()
}

export function drawPaperItem(ink: Ink, paper: Paper, u: number) {
  const { ctx } = ink
  const { packet } = paper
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
  if (paper.art === 'receipt')
    return ink.inside({ x: 0, y: 0 }, 0.07, () => {
      // Torn off at both ends.
      const edge = (y: number, way: 1 | -1): Corners => Array.from({ length: 9 }, (_, i) => [way * (-38 + i * 9.5), y + (i % 2 ? 4 : 0)])
      const outline = points([...edge(-46, 1), ...edge(41, -1)], u)
      paperPiece(ink, paper, outline, (across, down) => ({ x: (-38 + across * 76) * u, y: (-42 + down * 84) * u }), 0.115)
    })
  if (paper.art === 'pad')
    return ink.inside({ x: 0, y: 0 }, -0.06, () => {
      // A stack of sheets, glued together at the top.
      for (const down of [7, 3.5]) ink.polygon(points([[-37, -38], [37, -38], [37, 38 + down], [-37, 38 + down]], u), packet.side, 1.6)
      const outline = points([[-37, -38], [37, -38], [37, 30], [28, 38], [-37, 38]], u)
      paperPiece(ink, paper, outline, (across, down) => ({ x: (-37 + across * 74) * u, y: (-33 + down * 71) * u }), 0.1)
      // One corner curls up.
      ink.polygon(points([[37, 30], [27, 28], [28, 38]], u), paper.shade, 2.4)
      ink.shape(() => ctx.roundRect(-40 * u, -44 * u, 80 * u, 14 * u, 3 * u), packet.colour, 3)
    })
  const crumpled = points(
    [[-44, -22], [-30, -31], [-12, -24], [6, -34], [24, -25], [42, -29], [46, -8], [39, 6], [45, 24], [25, 32], [8, 25], [-8, 34], [-27, 26], [-43, 30], [-38, 8], [-47, -4]],
    u,
  )
  paperPiece(ink, paper, crumpled, (across, down) => ({ x: (-48 + across * 96) * u, y: (-34 + down * 68) * u }), 0.17)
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
  } else if (filter.art === 'cardboard') {
    // The card it was torn from, and the tip.
    ink.inside({ x: 0, y: -12 * u }, 0.1, () => {
      ink.polygon(points([[-40, -24], [40, -24], [40, 18], [28, 14], [18, 19], [6, 13], [-8, 18], [-22, 13], [-40, 17]], u), '#efe3cb', 3)
      label(ink, 'DR. KOVÁCS B.', 0, -11 * u, 11 * u, 70 * u, filter.detail)
      ink.line(points([[-24, 2], [24, 2]], u), 2 * u, filter.detail)
    })
    one(2, 27, -0.12, 2)
  } else if (filter.art === 'ticket')
    ink.inside({ x: 0, y: 0 }, -0.12, () => {
      // Bent in the middle: the right half leans back.
      ink.polygon(points([[-46, -25], [6, -28], [6, 25], [-46, 28]], u), filter.body, 3)
      ink.polygon(points([[6, -28], [45, -37], [45, 12], [6, 25]], u), '#d9d0ea', 3)
      ink.polygon(points([[-45, -24], [5, -27], [5, -14], [-45, -11]], u), filter.detail, 0)
      ink.polygon(points([[7, -27], [44, -36], [44, -24], [7, -14]], u), '#532273', 0)
      label(ink, 'BKV', -20 * u, 2 * u, 24 * u, 46 * u, filter.detail)
      label(ink, 'VONALJEGY', -20 * u, 19 * u, 8 * u, 46 * u, filter.detail)
      ink.shape(() => ctx.arc(29 * u, -2 * u, 5 * u, 0, 7), '#3b2a3f', 2.4)
      ink.line(points([[14, 13], [38, 5]], u), 2 * u, filter.detail)
    })
  else if (filter.art === 'light')
    ink.inside({ x: 6 * u, y: 0 }, -0.25, () => {
      // The strap that held it to a bicycle.
      ink.limb(points([[8, 12], [6, 30], [16, 38], [26, 29], [23, 12]], u), 5 * u, filter.body)
      drawFilterShape(ink, filter, 2.1 * u, 9)
    })
  else one(0, 0, -0.3, 2.3)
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

function emblem(ink: Ink, kind: 'camel' | 'sun', x: number, y: number, size: number, colour: string) {
  const { ctx } = ink
  ink.inside({ x, y }, 0, () => {
    if (kind === 'sun') {
      for (let i = 0; i < 12; i++) {
        const [c, s] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]
        ink.line([{ x: c * size * 0.62, y: s * size * 0.62 }, { x: c * size, y: s * size }], size * 0.16, colour)
      }
      return ink.shape(() => ctx.arc(0, 0, size * 0.46, 0, 7), colour, 0)
    }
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
  if (tobacco.art === 'tin') {
    heap(ink, tobacco, u, 0, -9, 36, 15, 60)
    // What is left of the donors.
    for (const [x, y, angle] of [[-20, -18, 0.5], [6, -24, -0.7], [24, -13, 0.25]] as const)
      ink.inside({ x: x * u, y: y * u }, angle, () => {
        ink.shape(() => ctx.roundRect(-12 * u, -5 * u, 24 * u, 10 * u, 2 * u), '#fff8ea', 2.6)
        ink.shape(() => ctx.rect(-12 * u, -5 * u, 11 * u, 10 * u), '#e39a45', 0)
        ink.shape(() => ctx.ellipse(12 * u, 0, 3 * u, 5 * u, 0, 0, 7), '#2f2622', 2)
      })
    ink.shape(() => ctx.roundRect(-44 * u, -6 * u, 88 * u, 40 * u, 7 * u), pack.colour, 3)
    ink.line(points([[-41, 1], [41, 1]], u), 2.5 * u, pack.flap)
    return label(ink, pack.label, 0, 18 * u, 17 * u, 78 * u, pack.ink)
  }
  const empty = tobacco.art === 'dregs'
  ink.inside({ x: 0, y: 0 }, empty ? 0.16 : -0.05, () => {
    if (empty) ink.polygon(points([[-40, -20], [-22, -34], [-5, -25], [14, -38], [40, -24], [40, 0], [-40, 0]], u), pack.flap, 3)
    else ink.shape(() => ctx.roundRect(-42 * u, -42 * u, 84 * u, 44 * u, 9 * u), pack.flap, 3)
    if (empty) heap(ink, tobacco, u, 0, -13, 20, 4, 16)
    else heap(ink, tobacco, u, 0, -17, 31, 13, 80)
    if (empty) ink.polygon(points([[-42, -13], [-20, -7], [-2, -14], [20, -6], [42, -12], [38, 27], [18, 33], [-6, 28], [-39, 34]], u), pack.colour, 3)
    else ink.shape(() => ctx.roundRect(-44 * u, -14 * u, 88 * u, 52 * u, 6 * u), pack.colour, 3)
    if (pack.leather) {
      ctx.setLineDash([5 * u, 5 * u])
      ctx.beginPath()
      ctx.roundRect(-39 * u, -9 * u, 78 * u, 42 * u, 4 * u)
      ctx.lineWidth = 1.8 * u
      ctx.strokeStyle = pack.ink
      ctx.stroke()
      ctx.setLineDash([])
    }
    const words = pack.emblem === 'camel' ? [pack.label] : pack.label.split(' ')
    if (pack.emblem) {
      emblem(ink, pack.emblem, (pack.emblem === 'sun' ? -27 : 0) * u, (pack.emblem === 'sun' ? 12 : empty ? 1 : 4) * u, (pack.emblem === 'sun' ? 13 : 12) * u, pack.ink)
      if (pack.emblem === 'camel') return label(ink, pack.label, 0, (empty ? 20 : 25) * u, 16 * u, 74 * u, pack.ink)
    }
    const x = pack.emblem ? 14 : 0
    words.forEach((word, i) => label(ink, word, x * u, (words.length > 1 ? 4 + i * 16 : 13) * u, 15 * u, (pack.emblem ? 52 : 70) * u, pack.ink))
  })
  // Crumbs that got away.
  if (empty) heap(ink, tobacco, u, 0, 41, 32, 5, 10)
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

export function drawLighter(ink: Ink, { art, colour, writing, fake, cat, gas }: Lighter, u: number) {
  const { ctx } = ink
  ink.inside({ x: 0, y: 0 }, 0.12, () => {
    if (art === 'zippo') {
      if (fake) {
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
      ink.shape(() => ctx.roundRect(-24 * u, -46 * u, 48 * u, 92 * u, 6 * u), colour, 3)
      ink.line(points([[-24, -15], [24, -15]], u), 3 * u, '#2b0f0a')
      ink.line(points([[-15, -38], [-15, -23]], u), 4 * u, '#e6ebee')
      ink.shape(() => ctx.roundRect(22 * u, -21 * u, 6 * u, 13 * u, 2 * u), '#8b949b', 2.4)
      label(ink, writing, 0, 14 * u, 16 * u, 40 * u, '#4c555c')
      // An engraved flourish on either side of the year.
      for (const y of [0, 28]) ink.line(points([[-14, y], [-5, y + 3], [5, y - 3], [14, y]], u), 2.2 * u, '#4c555c')
      return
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
    if (writing) ink.inside({ x: 5 * u, y: 10 * u }, -Math.PI / 2, () => label(ink, writing, 0, 0, 18 * u, 52 * u, '#2b0f0a'))
  })
}
