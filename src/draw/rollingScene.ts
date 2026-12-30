import type { Character } from '../character'
import { DRY, SLICES, SOGGY } from '../cigarette'
import { clamp, mix, type Point } from '../maths'
import { FILTER, FILTER_EDGE, FILTER_HOME_X, PACKET, PAPER, SHEET_START } from '../rolling/layout'
import type { Lesson } from '../rolling/lesson'
import type { Rolling, Strand } from '../rolling/rolling'
import type { Supplies } from '../supplies'
import type { Spot, View } from '../view'
import { drawFilterInside, drawFilterShape, drawTobaccoThrough, shadeRoll, sticksOut } from './cigarette'
import { drawFingers, drawPointing, drawThumb, type Side } from './hands'
import { INK, type Ink } from './ink'
import { drawPaperMarks, drawPrimusFront, drawPrimusLines, drawRolledPicture, drawSheetMarks } from './paper'

const RIGHT = PAPER.x + PAPER.width
const SLICE = PAPER.width / SLICES
const sliceX = (slice: number) => PAPER.x + (slice + 0.5) * SLICE

/** Draws everything on the table that has to do with rolling one cigarette, until it is finished. */
export class RollingScene {
  protected readonly ink: Ink
  protected readonly view: View
  protected readonly character: Character
  protected readonly supplies: Supplies
  protected tongueX: number | null = null

  constructor(ink: Ink, view: View, character: Character, supplies: Supplies) {
    this.ink = ink
    this.view = view
    this.character = character
    this.supplies = supplies
  }

  /** `packetGone` runs from 0 to 1 while the packet slides off the table after the first step. */
  draw(rolling: Rolling, time: number, packetGone: number) {
    if (rolling.step === 'paper') this.drawPulling(rolling)
    else {
      if (packetGone < 1) this.drawPacket(packetGone * 520)
      if (rolling.step === 'fill') this.drawFilling(rolling)
      if (rolling.step === 'roll' || rolling.step === 'lick') this.drawRolling(rolling, time)
    }
    for (const flying of rolling.flying) this.strand(this.view.at(flying.x, flying.y), flying.angle, 12, 0)
  }

  /** The see-through hand that shows a move, `idle` seconds after the player stopped. */
  drawGhost(ink: Ink, rolling: Rolling, lesson: Lesson, idle: number) {
    const cycle = (idle * 0.5) % 1
    const t = Math.min(1, cycle / 0.75)
    const go = t * t * (3 - 2 * t)
    const { lift } = rolling
    const tip = this.tipFor(rolling, lesson, idle, cycle, go)
    const at = this.view.at(tip.x, tip.y)
    const held = this.view.at(tip.x, tip.y - lift)
    const { filter, tobacco } = this.supplies
    if (lesson === 'filter' && filter) ink.inside(held, 0, () => drawFilterShape(ink, filter, held.scale * 1.2))
    if (lesson === 'tobacco')
      for (let i = 0; i < 14; i++) {
        const fall = ((idle * 1.6 + i / 14) % 1) * 46 * held.scale
        ink.strand(held.x + Math.sin(i * 3.3) * 14 * held.scale, held.y - 46 * held.scale + fall, i, 11 * tobacco.length * held.scale, tobacco.strands[i % tobacco.strands.length]!)
      }
    drawPointing(ink, this.character.hands, at, 88 * at.scale)
    // Fades in, and between repeats.
    const repeats = lesson !== 'tobacco'
    return 0.66 * clamp(Math.min(repeats ? (1 - cycle) * 6 : 1, repeats && idle > 2 ? cycle * 8 : 1, (idle - 0.5) * 4), 0, 1)
  }

  /** Where on the table the finger of the see-through hand is. `cycle` runs from 0 to 1 in each repeat, and `go` is how far the move is. */
  protected tipFor(rolling: Rolling, lesson: Lesson, idle: number, cycle: number, go: number): Point {
    const { lift } = rolling
    if (lesson === 'paper') return { x: 200, y: mix(PACKET.y + PACKET.depth + 55, PACKET.y + PACKET.depth + 160, go) }
    if (lesson === 'filter') return { x: mix(rolling.filter.x, FILTER_HOME_X, go), y: mix(rolling.filter.y, PAPER.y + PAPER.depth * 0.54, go) + lift }
    if (lesson === 'tobacco') return { x: 200 + Math.sin(idle * 2.6) * PAPER.width * 0.38, y: PAPER.y + PAPER.depth / 2 + lift }
    if (lesson === 'roll') return { x: 200, y: cycle < 0.5 ? PAPER.y + PAPER.depth - 24 + Math.sin(cycle * 50) * 18 : mix(PAPER.y + PAPER.depth - 14, PAPER.y + 38, (cycle - 0.5) * 2) }
    return { x: mix(PAPER.x + 8, RIGHT - 8, go), y: PAPER.y + 12 }
  }

  /** `i` picks one of the colours of the mix. */
  protected strand(at: Spot, angle: number, length: number, i: number) {
    const { strands, length: usual } = this.supplies.tobacco
    this.ink.strand(at.x, at.y, angle, length * usual * at.scale, strands[i % strands.length]!, 2.4 * at.scale)
  }

  /** Loose strands, drawn as one path per colour because there can be hundreds. */
  protected strands(list: Strand[]) {
    const { ctx } = this.ink
    const { strands: colours, length } = this.supplies.tobacco
    colours.forEach((colour, i) => {
      ctx.beginPath()
      for (const strand of list) {
        // The length of a strand never changes, so neither does its colour.
        if (Math.floor(strand.length * 100) % colours.length !== i) continue
        const { x, y, scale } = this.view.at(strand.x, strand.y, strand.height)
        const dx = (Math.cos(strand.angle) * strand.length * length * scale) / 2
        const dy = (Math.sin(strand.angle) * strand.length * length * scale) / 2
        ctx.moveTo(x - dx, y - dy)
        ctx.quadraticCurveTo(x + dy * 0.5, y - dx * 0.5, x + dx, y + dy)
      }
      ctx.lineWidth = 2.4 * this.ink.unit
      ctx.strokeStyle = colour
      ctx.stroke()
    })
  }

  protected hand(side: Side, tip: Point, scale: number) {
    return { side, tip, size: 100 * scale, floor: this.view.height }
  }

  private drawPulling(rolling: Rolling) {
    const { ink, view } = this
    const { hands } = this.character
    const tip = view.at(PACKET.x + 16, PACKET.y + PACKET.depth * 0.55, 8)
    const hand = this.hand(-1, tip, tip.scale)
    drawFingers(ink, hands, hand)
    const pad = this.supplies.paper.art === 'pad'
    // Out from under a packet, but off the top of a pad.
    if (pad) this.drawPad(0)
    this.drawSheet(rolling, SHEET_START + rolling.pull, () => SHEET_START + rolling.pull + PAPER.depth)
    if (pad) this.drawBinding(0)
    else this.drawPacket(0)
    drawThumb(ink, hands, hand)
  }

  /** What the sheet is pulled out of. */
  private drawPacket(away: number) {
    if (this.supplies.paper.art === 'pad') {
      this.drawPad(away)
      return this.drawBinding(away)
    }
    const { ink, view } = this
    const { ctx } = ink
    const { packet } = this.supplies.paper
    const { colour, side, name, small, ink: print } = packet
    const top = PACKET.y - away
    const near = top + PACKET.depth
    const right = PACKET.x + PACKET.width
    const thick = 14
    ink.polygon([view.at(PACKET.x, near), view.at(right, near), view.at(right, near, thick), view.at(PACKET.x, near, thick)], side)
    ink.polygon(
      [view.at(PACKET.x, top, thick), view.at(right, top, thick), view.at(right, near, thick), view.at(PACKET.x, near, thick)],
      colour,
    )
    if (packet.front) drawPrimusLines(ink, (across, down) => view.at(PACKET.x + across * PACKET.width, top + down * PACKET.depth, thick))
    const middle = view.at(PACKET.x + PACKET.width / 2, top + PACKET.depth / 2, thick)
    ctx.save()
    ctx.translate(middle.x, middle.y)
    ctx.scale(middle.scale, middle.scale * 0.8)
    if (packet.front) {
      // Smaller than the packet is deep, because it is seen at a slant.
      drawPrimusFront(ink, packet, PACKET.depth * 0.84)
      return ctx.restore()
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = print
    ctx.font = '34px "Titan One", system-ui, sans-serif'
    ctx.fillText(name ?? '', 0, small ? -7 : 2)
    if (small) {
      ctx.font = '13px "Titan One", system-ui, sans-serif'
      ctx.fillText(small, 0, 20)
    }
    ctx.restore()
  }

  /** A pad of sheets, with the next one on top. */
  private drawPad(away: number) {
    const { ink, view } = this
    const { ctx } = ink
    const { paper } = this.supplies
    const [left, right] = [PAPER.x - 5, RIGHT + 5]
    const top = PACKET.y - away
    const near = SHEET_START + PAPER.depth + 5 - away
    ink.polygon([view.at(left, top), view.at(right, top), view.at(right, near + 7), view.at(left, near + 7)], paper.packet.side)
    const sheet = [view.at(left, top), view.at(right, top), view.at(right, near), view.at(left, near)]
    ink.polygon(sheet, paper.sheet, 2.4)
    ctx.save()
    ctx.beginPath()
    for (const point of sheet) ctx.lineTo(point.x, point.y)
    ctx.clip()
    drawSheetMarks(ink, paper, (across, down) => view.at(PAPER.x + across * PAPER.width, SHEET_START - away + down * PAPER.depth))
    ctx.restore()
  }

  /** What holds the pad together along its far edge. */
  private drawBinding(away: number) {
    const { ink, view } = this
    const { colour } = this.supplies.paper.packet
    const top = PACKET.y - away
    ink.polygon([view.at(PAPER.x - 9, top - 4, 6), view.at(RIGHT + 9, top - 4, 6), view.at(RIGHT + 9, top + 26, 6), view.at(PAPER.x - 9, top + 26, 6)], colour)
  }

  /** The sheet from its far edge to a near edge that may follow the roll. Rips start at the far edge. */
  private drawSheet(rolling: Rolling, top: number, nearEdge: (slice: number) => number) {
    const { ink, view, supplies } = this
    const { ctx } = ink
    // The sheet curls up a little at the sides.
    const curl = (x: number) => 9 * ((x - 200) / (PAPER.width / 2)) ** 2
    const at = (x: number, y: number) => view.at(x, y, curl(x) * clamp((nearEdge(SLICES / 2) - top) / 60, 0, 1))
    const far: Point[] = [at(PAPER.x, top)]
    for (const rip of [...rolling.rips].sort((a, b) => a.at - b.at)) {
      const x = PAPER.x + rip.at * PAPER.width
      const deep = Math.min(rip.depth * 48, Math.max(0, nearEdge(rip.at * SLICES) - top))
      far.push(at(x - 9, top), at(x - 3, top + deep * 0.7), at(x + 2, top + deep), at(x + 5, top + deep * 0.5), at(x + 10, top))
    }
    far.push(at(RIGHT, top))
    const outline = [...far, at(RIGHT, nearEdge(SLICES - 1)), at(200, nearEdge(SLICES / 2)), at(PAPER.x, nearEdge(0))]
    ink.polygon(outline, supplies.paper.sheet)
    ctx.save()
    ctx.beginPath()
    for (const point of outline) ctx.lineTo(point.x, point.y)
    ctx.clip()
    drawSheetMarks(ink, supplies.paper, (across, down) => view.at(PAPER.x + across * PAPER.width, top + down * PAPER.depth, 3))
    ctx.restore()

    // The glue strip, slice by slice, so it can show where it is wet.
    const deep = Math.min(9, nearEdge(0) - top - 4, nearEdge(SLICES - 1) - top - 4)
    if (deep < 2) return
    for (let i = 0; i < SLICES; i++) {
      const x = PAPER.x + i * SLICE
      if (rolling.rips.some((rip) => Math.abs(sliceX(i) - PAPER.x - rip.at * PAPER.width) < 10)) continue
      const wet = rolling.wetness[i]!
      const corners = [at(x, top + 4), at(x + SLICE, top + 4), at(x + SLICE, top + 4 + deep), at(x, top + 4 + deep)]
      ctx.beginPath()
      for (const point of corners) ctx.lineTo(point.x, point.y)
      ctx.fillStyle = wet > SOGGY ? '#5b9bd0' : wet > DRY ? '#a9d3ea' : supplies.paper.glue
      ctx.fill()
    }
  }

  private drawFilling(rolling: Rolling) {
    const { ink, view } = this
    const { ctx } = ink
    const top = PAPER.y + rolling.sheetOffset
    this.drawSheet(rolling, top, () => top + PAPER.depth)
    this.strands(rolling.strands.filter((strand) => !strand.height))
    const { filter } = rolling
    const held = rolling.grip === 'filter'
    if (held) {
      const left = PAPER.x + 3
      const right = left + FILTER.length - 2
      ctx.setLineDash([5 * ink.unit, 5 * ink.unit])
      ink.polygon(
        [view.at(left, PAPER.y + 20, 5), view.at(right, PAPER.y + 20, 4), view.at(right, PAPER.y + PAPER.depth - 6, 4), view.at(left, PAPER.y + PAPER.depth - 6, 5)],
        'rgba(240, 178, 84, 0.3)',
        2,
      )
      ctx.setLineDash([])
    }
    if (rolling.hasFilter) this.drawFilter(rolling, 1.1 * (1 + (held ? 0.3 : 0) + Math.sin(filter.bounce * 9) * filter.bounce * 0.25))
    this.strands(rolling.strands.filter((strand) => strand.height))
    if (rolling.grip === 'sprinkle') this.drawPinch(rolling)
  }

  /** The tobacco between the player's fingers. */
  protected drawPinch({ finger, lift }: Rolling) {
    const pinch = this.view.at(finger.x, finger.y - lift, 52)
    for (let i = 0; i < 18; i++)
      this.strand({ ...pinch, x: pinch.x + Math.sin(i * 3.3) * 14 * pinch.scale, y: pinch.y + Math.cos(i * 5.1) * 9 * pinch.scale }, i, 12, i)
  }

  private drawFilter({ filter }: Rolling, size: number) {
    const item = this.supplies.filter
    if (!item) return
    const at = this.view.at(filter.x, filter.y, FILTER.radius)
    this.ink.inside(at, filter.angle, () => drawFilterShape(this.ink, item, at.scale * size, 8, FILTER.length / 1.1))
  }

  private drawRolling(rolling: Rolling, time: number) {
    const { ink, view } = this
    const { ctx } = ink
    const { hands } = this.character
    const licking = rolling.step === 'lick'
    const closing = clamp(rolling.seal, 0, 1)
    const near = (slice: number) => rolling.rollY(slice)
    const top = mix(PAPER.y, Math.min(near(0), near(SLICES - 1)), closing)

    // The roll itself: a tube as thick as its tobacco.
    const tube = Array.from({ length: SLICES }, (_, i) => {
      const radius = this.radius(rolling, i) * (1 - rolling.squash * 0.13)
      const spot = view.at(sliceX(i), near(i), radius)
      return { ...spot, radius: radius * spot.scale }
    })
    const lean = rolling.grip === 'roll' ? clamp((rolling.finger.x - 200) * 0.1, -14, 14) * ink.unit : 0
    const rest = rolling.grip === 'roll' ? 0 : 8 * ink.unit
    const hold = (slice: number, side: Side) => {
      const at = tube[slice]!
      return this.hand(side, { x: at.x + lean, y: at.y + at.radius * 0.1 + rest }, at.scale * 0.95)
    }
    const left = hold(licking ? 1 : 4, -1)
    const right = hold(licking ? SLICES - 2 : SLICES - 5, 1)

    this.strands(rolling.strands.filter((s) => s.x < PAPER.x || s.x > RIGHT || s.y < PAPER.y || s.y > PAPER.y + PAPER.depth))
    drawFingers(ink, hands, left)
    drawFingers(ink, hands, right)
    this.drawSheet(rolling, top, near)

    // Tobacco that is not rolled in yet still lies on the paper.
    ctx.save()
    ctx.beginPath()
    for (const point of [view.at(PAPER.x, top), view.at(RIGHT, top), view.at(RIGHT, near(SLICES - 1)), view.at(PAPER.x, near(0))])
      ctx.lineTo(point.x, point.y)
    ctx.clip()
    if (!closing) {
      this.strands(rolling.strands)
      if (rolling.filterIsIn && !rolling.filterTaken) this.drawFilter(rolling, 1.1)
    }
    ctx.restore()

    for (const [i, turn] of [[0, 0], [SLICES - 1, 40]] as const) {
      const end = tube[i]!
      if (i === 0 && rolling.filterIsIn && rolling.filter.x < FILTER_EDGE) continue
      for (let j = 0; j < 7; j++)
        this.strand({ ...end, x: end.x + (i ? 4 : -4) * end.scale, y: end.y + Math.sin(j * 2.4 + turn) * end.radius * 0.7 }, Math.sin(j * 4 + turn) * 0.6, 14, j)
    }
    const { filter } = rolling
    const item = rolling.filterIsIn && filter.x < FILTER_EDGE ? this.supplies.filter : null
    const isCrooked = sticksOut({ filter: { at: 0, angle: filter.angle } })
    if (item && isCrooked && rolling.filterTaken) {
      const end = tube[0]!
      ink.inside({ x: end.x + (6 - 16 * rolling.filterTaken) * end.scale, y: end.y }, filter.angle, () => drawFilterShape(ink, item, end.scale, Math.max(8, end.radius / end.scale)))
    }
    const upper = tube.map((slice, i) => ink.wobble({ x: slice.x, y: slice.y - slice.radius }, i, 0.15))
    const lower = tube.map((slice, i) => ink.wobble({ x: slice.x, y: slice.y + slice.radius }, i + 100, 0.15))
    const outline = [...upper, ...lower.reverse()]
    const { paper, tobacco } = this.supplies
    ink.polygon(outline, paper.rolled, 3.8)
    /** How far the roll is turned at a slice, in radians. */
    const turned = (slice: number) => mix(rolling.rolledLeft, rolling.rolledRight, slice / SLICES) * 9
    const slices = tube.map((slice) => ({ ...slice, angle: 0 }))
    ctx.save()
    ctx.beginPath()
    for (const point of outline) ctx.lineTo(point.x, point.y)
    ctx.clip()
    drawRolledPicture(ink, paper, slices, turned)
    shadeRoll(ink, slices, paper.shade)
    drawTobaccoThrough(ink, tobacco, slices, rolling.tobacco, tube[SLICES >> 1]!.scale)
    drawPaperMarks(ink, paper, slices, turned)
    ctx.restore()
    // Creases turn with the roll, so you see it roll.
    for (let crease = 0; crease < 3; crease++) {
      let run: Point[] = []
      const flush = () => {
        if (run.length > 1) ink.line(run, 1.8 * ink.unit, paper.seam)
        run = []
      }
      for (let i = 1; i < SLICES - 1; i++) {
        const turn = (turned(i) + crease * 2.1) % (Math.PI * 2)
        if (turn > Math.PI) flush()
        else run.push({ x: tube[i]!.x, y: tube[i]!.y + Math.cos(turn) * tube[i]!.radius * 0.85 })
      }
      flush()
    }
    if (item && !isCrooked) drawFilterInside(ink, item, slices, tube[0]!.scale, rolling.filterTaken)
    drawThumb(ink, hands, left)
    drawThumb(ink, hands, right)
    if (licking && !rolling.seal) this.drawTongue(rolling, time)
    if (!licking) this.tongueX = null
  }

  private radius(rolling: Rolling, slice: number) {
    const loose = 1.35 - 0.35 * clamp(rolling.packing[slice]!, 0, 1.5)
    const radius = 5 + Math.sqrt(rolling.tobacco[slice]!) * 6.3 * loose
    if (!rolling.filterIsIn) return radius
    const distance = (sliceX(slice) - rolling.filter.x) / 15
    return Math.max(radius, FILTER.radius + 1) + (rolling.filter.x > FILTER_EDGE ? 7 * Math.exp(-(distance ** 2)) : 0)
  }

  /** Where the glue is. */
  protected get tongueY() {
    return PAPER.y
  }

  protected drawTongue(rolling: Rolling, time: number) {
    const { ink, view } = this
    const licking = rolling.grip === 'lick'
    const target = clamp(licking ? rolling.finger.x : PAPER.x + 20, PAPER.x - 8, RIGHT + 8)
    // Straight to the finger while licking, so it never lags behind.
    this.tongueX = this.tongueX === null || licking ? target : mix(this.tongueX, target, 0.2)
    const tip = view.at(this.tongueX, this.tongueY + (licking ? Math.sin(time * 22) * 2 : 30))
    const u = tip.scale
    const root = { x: view.width / 2 + (tip.x - view.width / 2) * 0.4, y: view.height + 60 * u }
    const start = { x: tip.x, y: tip.y + 30 * u }
    ink.line([root, start], 66 * u, INK)
    ink.line([root, start], 59 * u, '#ff7f93')
    ink.line([{ x: mix(root.x, start.x, 0.2), y: mix(root.y, start.y, 0.2) }, { x: start.x, y: start.y + 18 * u }], 4 * u, '#cf4c66')
  }
}
