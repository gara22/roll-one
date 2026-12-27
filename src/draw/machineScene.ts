import { DRY, SLICES, SOGGY } from '../cigarette'
import { clamp, mix, type Point } from '../maths'
import { FILTER, FILTER_HOME_X, PAPER } from '../rolling/layout'
import type { Lesson } from '../rolling/lesson'
import { GAP_Y, MACHINE, type MachineRolling } from '../rolling/machine'
import { drawFilterShape } from './cigarette'
import { drawFingers, drawThumb } from './hands'
import { INK } from './ink'
import { drawSheetMarks } from './paper'
import { RollingScene } from './rollingScene'

const METAL = { light: '#c3c9cd', middle: '#a3abb1', dark: '#7b848b' }
const BAND = { colour: '#fbfdfe', shade: '#d5e2ea', dip: '#c3d3dd', print: '#2ba0e2' }
const RIGHT = PAPER.x + PAPER.width
const ROLLER = { radius: 23, up: 25, from: PAPER.x - 10, to: RIGHT + 10 }
/** How far from the gap the middle of each roller is while it is open and closed. */
const APART = { open: 37, closed: 25 }
/** How high the frame is at its ends, and how thick. */
const END = { high: 46, thick: 14 }
/** How much paper sticks out before it goes in, and at the end, when only the glue is left. */
const SHEET = { all: 118, glue: 17 }

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Draws rolling a cigarette with a tekerő. */
export class MachineScene extends RollingScene {
  override draw(rolling: MachineRolling, time: number) {
    if (rolling.step === 'done') return
    const { ink, view } = this
    const { hands } = this.character
    const isTurning = rolling.step === 'roll'
    const apart = mix(APART.open, APART.closed, rolling.closed)
    /** The rollers stay in the player's hands from the moment they are closed. */
    const holds = rolling.step !== 'fill'
    const slip = rolling.grip === 'roll' ? Math.sin(rolling.turned * 40) * 3 : 0
    const thumbs = holds
      ? ([-1, 1] as const).map((side) => {
          const at = view.at(side < 0 ? PAPER.x + 22 : RIGHT - 22, GAP_Y + apart + 8 + slip, ROLLER.up + ROLLER.radius * 0.6)
          return this.hand(side, at, at.scale * 0.95)
        })
      : []

    this.strands(rolling.strands.filter((strand) => !strand.height && !rolling.caught.includes(strand)))
    for (const thumb of thumbs) drawFingers(ink, hands, thumb)
    this.drawFrame()
    this.drawRoller(GAP_Y - apart, rolling.turned, rolling.closed)
    this.drawInside(rolling, apart)
    if (rolling.fed > -0.35 && holds) this.drawPaper(rolling)
    this.drawRoller(GAP_Y + apart, rolling.turned, rolling.closed)
    this.drawEnds()
    this.strands(rolling.strands.filter((strand) => strand.height))
    if (rolling.grip === 'filter') this.drawLoose(rolling, 1.4)
    else if (rolling.hasFilter && !rolling.filterIsIn) this.drawLoose(rolling, 1.1)
    if (rolling.grip === 'sprinkle') this.drawPinch(rolling)
    for (const thumb of thumbs) drawThumb(ink, hands, thumb)
    if (rolling.step === 'lick' && !rolling.seal) this.drawTongue(rolling, time)
    if (isTurning) this.tongueX = null
  }

  protected override tipFor(rolling: MachineRolling, lesson: Lesson, idle: number, cycle: number, go: number): Point {
    if (lesson === 'filter') return { x: mix(rolling.filter.x, FILTER_HOME_X, go), y: mix(rolling.filter.y, GAP_Y, go) + rolling.lift }
    if (lesson === 'tobacco') return { x: 200 + Math.sin(idle * 2.6) * PAPER.width * 0.36, y: GAP_Y + rolling.lift }
    if (lesson === 'roll') return { x: 200, y: mix(GAP_Y - 4, GAP_Y + 115, go) }
    if (lesson === 'lick') return { x: mix(PAPER.x + 8, RIGHT - 8, go), y: GAP_Y - 28 }
    return super.tipFor(rolling, lesson, idle, cycle, go)
  }

  /** The tongue reaches the glue, which stands up out of the gap. */
  protected override get tongueY() {
    return GAP_Y - 30
  }

  /** The floor of the frame. */
  private drawFrame() {
    const { ink, view } = this
    const { left, right, top, bottom } = MACHINE
    ink.polygon([view.at(left - 6, top + 12), view.at(right + 8, top + 12), view.at(right + 10, bottom + 12), view.at(left - 6, bottom + 12)], 'rgba(43, 15, 10, 0.25)', 0)
    ink.polygon([view.at(left, bottom), view.at(right, bottom), view.at(right, bottom, 9), view.at(left, bottom, 9)], METAL.middle)
    ink.polygon([view.at(left, top, 9), view.at(right, top, 9), view.at(right, bottom, 9), view.at(left, bottom, 9)], METAL.dark)
  }

  /** The upright plates that hold the rollers. */
  private drawEnds() {
    const { ink, view } = this
    const { left, right, top, bottom } = MACHINE
    for (const [from, to, inner] of [[left, left + END.thick, left + END.thick], [right - END.thick, right, right - END.thick]] as const) {
      ink.polygon([view.at(inner, top, END.high), view.at(inner, bottom, END.high), view.at(inner, bottom, 9), view.at(inner, top, 9)], METAL.dark, 2.6)
      ink.polygon([view.at(from, bottom), view.at(to, bottom), view.at(to, bottom, END.high), view.at(from, bottom, END.high)], METAL.middle)
      ink.polygon([view.at(from, top, END.high), view.at(to, top, END.high), view.at(to, bottom, END.high), view.at(from, bottom, END.high)], METAL.light)
      // The slots that the rollers sit in.
      const middle = (from + to) / 2
      for (const y of [GAP_Y - 30, GAP_Y + 26]) ink.line([view.at(middle, y - 11, END.high), view.at(middle, y + 11, END.high)], 4.5 * view.at(middle, y).scale, INK)
    }
  }

  /** One roller, with the band around it. The logos on it move as it turns. */
  private drawRoller(y: number, turned: number, closed: number) {
    const { ink, view } = this
    const { ctx } = ink
    const a = view.at(ROLLER.from, y, ROLLER.up)
    const b = view.at(ROLLER.to, y, ROLLER.up)
    const [r, s] = [ROLLER.radius * a.scale, a.scale]
    // The pins at its ends.
    ink.limb([view.at(MACHINE.left + 8, y, ROLLER.up), view.at(MACHINE.right - 8, y, ROLLER.up)], 9 * s, METAL.light)
    const body = () => ctx.roundRect(a.x, a.y - r, b.x - a.x, 2 * r, 5 * s)
    ink.shape(body, BAND.colour, 3.5)
    ctx.save()
    ctx.beginPath()
    body()
    ctx.clip()
    ctx.fillStyle = BAND.shade
    ctx.fillRect(a.x, a.y + r * 0.5, b.x - a.x, r * 0.5)
    const around = turned * 16 + closed + y * 0.05
    ctx.font = '17px "Titan One", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = BAND.print
    for (let row = 0; row < 3; row++) {
      const turn = (((around + (row * 2 * Math.PI) / 3) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
      // Only the half that faces the player.
      if (turn > Math.PI) continue
      const flat = Math.sin(turn)
      if (flat < 0.12) continue
      for (let i = -1; i < 5; i++) {
        ctx.save()
        ctx.translate(a.x + (38 + i * 56 + row * 19) * s, a.y - Math.cos(turn) * r)
        ctx.scale(s, s * flat)
        ctx.rotate(-0.35)
        ctx.fillText('OCB', 0, 0)
        ctx.restore()
      }
    }
    ctx.restore()
  }

  /** What lies in the dip of the band between the rollers. */
  private drawInside(rolling: MachineRolling, apart: number) {
    const { ink, view } = this
    const high = ROLLER.up + 4
    ink.polygon(
      [view.at(PAPER.x - 6, GAP_Y - apart, high), view.at(RIGHT + 6, GAP_Y - apart, high), view.at(RIGHT + 6, GAP_Y + apart, high), view.at(PAPER.x - 6, GAP_Y + apart, high)],
      BAND.dip,
      0,
    )
    const { caught } = rolling
    this.strands(caught.filter((strand) => !strand.height).map((strand) => ({ ...strand, height: high })))
    const { filter } = this.supplies
    if (!filter || !rolling.filterIsIn || rolling.grip === 'filter') return
    const at = view.at(rolling.filter.x, rolling.filter.y, high)
    const bounce = 1 + Math.sin(rolling.filter.bounce * 9) * rolling.filter.bounce * 0.2
    ink.inside(at, 0, () => drawFilterShape(ink, filter, at.scale * 1.1 * bounce, 8, FILTER.length / 1.1))
  }

  /** The filter in the fingers or still on the table. */
  private drawLoose({ filter }: MachineRolling, size: number) {
    const item = this.supplies.filter
    if (!item) return
    const at = this.view.at(filter.x, filter.y, FILTER.radius)
    this.ink.inside(at, filter.angle, () => drawFilterShape(this.ink, item, at.scale * size, 8, FILTER.length / 1.1))
  }

  /** The paper stands in the gap and leans back. It comes from behind and goes in as the rollers turn, down to its glue. */
  private drawPaper(rolling: MachineRolling) {
    const { ink, view, supplies } = this
    const { ctx } = ink
    const { paper } = supplies
    const coming = smooth(clamp(-rolling.fed / 0.35, 0, 1))
    const closing = clamp(rolling.seal, 0, 1)
    const out = mix(SHEET.all, SHEET.glue, clamp(rolling.fed, 0, 1)) * (1 - closing)
    if (out < 1) return
    /** `along` runs from the gap to the far edge, in units. */
    const at = (x: number, along: number) => view.at(x, GAP_Y - along * 0.62 - coming * 40, ROLLER.up + 12 + along * 0.62 + coming * 190)
    const far: Point[] = [at(PAPER.x, out)]
    for (const rip of [...rolling.rips].sort((a, b) => a.at - b.at)) {
      const x = PAPER.x + rip.at * PAPER.width
      const deep = Math.min(rip.depth * 48, out * 0.8)
      far.push(at(x - 9, out), at(x - 2, out - deep * 0.7), at(x + 2, out - deep), at(x + 5, out - deep * 0.4), at(x + 10, out + 4))
    }
    const outline = [...far, at(RIGHT, out), at(RIGHT, 0), at(PAPER.x, 0)]
    ink.polygon(outline, paper.sheet)
    ctx.save()
    ctx.beginPath()
    for (const point of outline) ctx.lineTo(point.x, point.y)
    ctx.clip()
    drawSheetMarks(ink, paper, (across, down) => at(PAPER.x + across * PAPER.width, out - down * SHEET.all))
    ctx.restore()
    const strip = Math.min(9, out - 3)
    for (let i = 0; i < SLICES; i++) {
      const x = PAPER.x + (i * PAPER.width) / SLICES
      if (rolling.rips.some((rip) => Math.abs((i + 0.5) / SLICES - rip.at) < 0.045)) continue
      const wet = rolling.wetness[i]!
      const right = x + PAPER.width / SLICES
      ctx.beginPath()
      for (const point of [at(x, out - 2), at(right, out - 2), at(right, out - 2 - strip), at(x, out - 2 - strip)]) ctx.lineTo(point.x, point.y)
      ctx.fillStyle = wet > SOGGY ? '#5b9bd0' : wet > DRY ? '#a9d3ea' : paper.glue
      ctx.fill()
    }
  }
}
