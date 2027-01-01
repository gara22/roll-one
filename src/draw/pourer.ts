import { clamp, type Point } from '../maths'
import type { Files } from '../places/place'
import { type Mood, MOODS, type Pourer } from '../pourer'
import { HOME_EDGE, type View } from '../view'
import type { Area, Company } from './backdrop'
import type { Head } from './friends'
import type { Ink } from './ink'

/** The size of the pictures, and in them the middle of the face, the top of it and half its width. */
const PICTURE = { width: 400, height: 740 }
const FACE = { x: 220, top: 14, half: 112, mouth: 272 }
/** How large they are at each step, in units of the Place per unit of the picture. They lean in closer. */
const SIZES = [0.47, 0.51, 0.57, 0.64]
/** Where the top of the head is. On a phone they stand further left, to leave room for what they say. */
const TOP = -532
const ASIDE = { phone: -44, wide: 0 }
/** Seconds in which they rise from behind the table, and seconds between two pictures of them. */
const RISING = 0.35
const EVERY = 1 / 24

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Draws a Pourer, who comes up behind the table and the Friends. */
export class PourerScene implements Company {
  version = 0
  /** How far up they are, from 0 to 1. */
  raised = 0
  private readonly view: View
  private readonly pourer: Pourer
  private readonly images: Record<Mood, HTMLImageElement>
  /** Each picture at the size it was last needed, because drawing an SVG file is slow. */
  private readonly sheets = new Map<Mood, HTMLCanvasElement>()
  private mood: Mood = 'friendly'
  private size = SIZES[0]!
  private time = 0
  private untilNext = 0
  private calm = false

  constructor(view: View, pourer: Pourer, files: Files) {
    this.view = view
    this.pourer = pourer
    this.images = Object.fromEntries(MOODS.map((mood) => [mood, Object.assign(new Image(), { src: files[mood] })])) as Record<Mood, HTMLImageElement>
  }

  /** `calm` is for people who asked for less motion: they are there or not. */
  update(dt: number, calm: boolean) {
    const { pourer } = this
    const isThere = pourer.state !== null
    if (isThere) {
      this.mood = pourer.mood
      if (pourer.isOffering) this.size = SIZES[pourer.insistence]!
    }
    const before = this.raised
    this.calm = calm
    this.raised = calm ? Number(isThere) : clamp(this.raised + (isThere ? dt : -dt) / RISING, 0, 1)
    this.time += dt
    this.untilNext -= dt
    if ((before === 0 && this.raised === 0) || this.untilNext > 0) return
    this.untilNext = EVERY
    this.version++
  }

  /** Their face on the screen, for placing what they say. */
  get head(): Head {
    const { x, y, scale } = this.view.layer(1)
    const { left, top } = this.at
    return {
      mouth: { x: x + (left + FACE.x * this.size) * scale, y: y + (top + FACE.mouth * this.size) * scale },
      top: y + (top + FACE.top * this.size) * scale,
      half: FACE.half * this.size * scale,
    }
  }

  /** Where their hands are, in the units of the pictures. */
  get hands(): Point {
    return { x: this.at.left + FACE.x * this.size + 50, y: HOME_EDGE - 20 }
  }

  get areas(): Area[] {
    if (!this.raised) return []
    const { x, y, scale } = this.view.layer(1)
    const { left, top } = this.at
    const spare = 12
    return [{
      x: x + (left - spare) * scale,
      y: y + (top - spare) * scale,
      width: (PICTURE.width * this.size + 2 * spare) * scale,
      height: Math.max(0, HOME_EDGE + 10 - top + spare) * scale,
    }]
  }

  drawBehind({ ctx }: Ink) {
    if (!this.raised) return
    const { x, y, scale } = this.view.layer(1)
    const { left, top } = this.at
    const [width, height] = [PICTURE.width * this.size * scale, PICTURE.height * this.size * scale]
    const sheet = this.sheetFor(this.mood, width, height)
    if (!sheet) return
    ctx.save()
    // Nothing of them below the edge of the table, where they would stick out beside it.
    ctx.beginPath()
    ctx.rect(0, 0, this.view.width, y + (HOME_EDGE + 6) * scale)
    ctx.clip()
    const foot = { x: x + left * scale + width / 2, y: y + top * scale + height }
    ctx.translate(foot.x, foot.y)
    ctx.rotate(this.sway)
    ctx.drawImage(sheet, -width / 2, -height, width, height)
    ctx.restore()
  }

  drawInFront() {}

  private get at() {
    const down = (1 - smooth(this.raised)) * (HOME_EDGE - TOP + 20)
    const bob = this.calm ? 0 : Math.abs(Math.sin(this.time * 7)) * (this.pourer.since < 1.6 ? 5 : 1)
    const middle = this.view.isWide ? ASIDE.wide : ASIDE.phone
    return { left: middle - FACE.x * this.size, top: TOP + down - bob }
  }

  private get sway() {
    return this.calm ? 0 : Math.sin(this.time * 1.9) * 0.012
  }

  private sheetFor(mood: Mood, width: number, height: number) {
    const image = this.images[mood]
    if (!image.complete || !image.naturalWidth) return null
    const ratio = Math.min(2, window.devicePixelRatio)
    const [wide, tall] = [Math.ceil(width * ratio), Math.ceil(height * ratio)]
    const sheet = this.sheets.get(mood) ?? document.createElement('canvas')
    if (sheet.width !== wide || sheet.height !== tall) {
      sheet.width = wide
      sheet.height = tall
      sheet.getContext('2d')!.drawImage(image, 0, 0, wide, tall)
      this.sheets.set(mood, sheet)
    }
    return sheet
  }
}

/** Several kinds of company as one. The first is furthest back. */
export function together(...all: Company[]): Company {
  return {
    version: all.reduce((sum, { version }) => sum + version, 0),
    areas: all.flatMap(({ areas }) => areas),
    drawBehind: (ink) => all.forEach((one) => one.drawBehind(ink)),
    drawInFront: (ink) => all.forEach((one) => one.drawInFront(ink)),
  }
}
