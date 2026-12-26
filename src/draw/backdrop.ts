import type { Daze } from '../daze'
import type { Mirage, Pictures, Place } from '../places/place'
import type { Placement, View } from '../view'
import { INK } from './ink'

/**
 * Every picture of a Place shows this part of the world, in units. The middle of the table is at
 * 0, 0, so the size of the file itself does not matter, only its proportions.
 */
const FRAME = { left: -1450, top: -1500, width: 2900, height: 2150 }

/** How much of the view's movement the middle picture follows. */
export const MIDDLE_DEPTH = 0.88

/** From back to front, with how much of the view's movement each one follows. */
const LAYERS: [keyof Pictures, number][] = [
  ['far', 0.75],
  ['middle', MIDDLE_DEPTH],
  ['near', 1],
]

/** Phones refuse to draw on canvases with more pixels than this. */
const MOST_PIXELS = 16_000_000

interface Layer {
  image: HTMLImageElement
  depth: number
  /** The picture at the size of this screen, because drawing an SVG file every frame is slow. */
  sheet: HTMLCanvasElement
  left: number
  top: number
  /** Pixels on the sheet per unit, or 0 while it still has to be drawn. */
  sharpness: number
}

/** A mirage with its picture at the size of this screen. */
interface Sight extends Mirage {
  image: HTMLImageElement
  sheet: HTMLCanvasElement
}

/** The pictures of the Place the player is in, one behind the other. They include the table. */
export class Backdrop {
  private place: Place | null = null
  private layers: Layer[] = []
  private sights: Sight[] = []
  private ratio = 1
  /** The layers put together for the current view, which stands still most of the time. */
  private readonly still = document.createElement('canvas')
  private stillView = ''
  private lastView = ''

  show(place: Place) {
    if (place === this.place) return
    this.place = place
    this.layers = LAYERS.map(([name, depth], i) => {
      const image = new Image()
      image.src = place.pictures[name]
      // The sheets are used again, because phones allow only so much canvas.
      return { image, depth, sheet: this.layers[i]?.sheet ?? document.createElement('canvas'), left: 0, top: 0, sharpness: 0 }
    })
    this.sights = place.mirages.map((mirage) => {
      const image = new Image()
      image.src = place.miragePictures[mirage.picture]!
      return { ...mirage, image, sheet: document.createElement('canvas') }
    })
    this.stillView = ''
  }

  /** Call when the screen changes. `ratio` is the number of screen pixels per CSS pixel. */
  refit(ratio: number) {
    this.ratio = ratio
    for (const layer of this.layers) layer.sharpness = 0
    this.stillView = ''
  }

  draw(ctx: CanvasRenderingContext2D, view: View, daze: Daze) {
    // All at once, so the Place does not appear in pieces.
    if (!this.layers.every(({ image }) => image.complete)) {
      ctx.fillStyle = this.place?.colour ?? INK
      ctx.fillRect(0, 0, view.width, view.height)
      return
    }
    const { x, y, scale } = view.layer(1)
    // To a twentieth of a pixel, because the view never quite stops easing.
    const { silliness, longing } = daze
    const rocking = silliness > 0 ? daze.time * 50 : 0
    const looking = [x * 20, y * 20, scale * 20_000, view.swayBehind * 20, silliness * 50, longing * 50, rocking].map(Math.round).join()
    const moving = looking !== this.lastView
    this.lastView = looking
    // While the view moves, keeping the result would only cost an extra copy.
    if (moving) return this.compose(ctx, view, daze)
    if (looking !== this.stillView) {
      const { still, ratio } = this
      still.width = Math.round(view.width * ratio)
      still.height = Math.round(view.height * ratio)
      const sheet = still.getContext('2d')!
      sheet.setTransform(ratio, 0, 0, ratio, 0, 0)
      this.compose(sheet, view, daze)
      this.stillView = looking
    }
    ctx.drawImage(this.still, 0, 0, view.width, view.height)
  }

  private compose(ctx: CanvasRenderingContext2D, view: View, daze: Daze) {
    ctx.fillStyle = this.place?.colour ?? INK
    ctx.fillRect(0, 0, view.width, view.height)
    this.layers.forEach((layer, i) => {
      // A picture that failed to load is left out; the game works without it.
      if (!layer.image.naturalWidth) return
      if (!layer.sharpness) this.prepare(layer, view)
      const { x, y, scale } = view.layer(layer.depth)
      const { sheet, left, top, sharpness } = layer
      // Only the part in sight, on whole pixels: a straight copy is much faster than a blended one.
      const zoom = scale / sharpness
      const whole = (value: number) => Math.round(value * this.ratio) / this.ratio
      const from = { x: whole(x + left * scale), y: whole(y + top * scale) }
      const cut = { x: Math.max(0, Math.floor(-from.x / zoom)), y: Math.max(0, Math.floor(-from.y / zoom)) }
      const width = Math.min(sheet.width - cut.x, Math.ceil(view.width / zoom) + 2)
      const height = Math.min(sheet.height - cut.y, Math.ceil(view.height / zoom) + 2)
      if (width <= 0 || height <= 0 || from.y >= view.height) return
      ctx.drawImage(sheet, cut.x, cut.y, width, height, from.x + cut.x * zoom, from.y + cut.y * zoom, width * zoom, height * zoom)
      for (const sight of this.sights) if (sight.layer === LAYERS[i]![0]) this.drawSight(ctx, sight, layer, { x, y, scale }, daze)
    })
  }

  private drawSight(ctx: CanvasRenderingContext2D, sight: Sight, { sharpness }: Layer, at: Placement, daze: Daze) {
    const { image, sheet } = sight
    const strength = sight.when === 'drunk' ? daze.silliness : daze.longing
    // Mirages are not worth waiting for: they appear once they are ready.
    if (!strength || !image.complete || !image.naturalWidth) return
    const width = Math.ceil(image.naturalWidth * sharpness)
    const height = Math.ceil(image.naturalHeight * sharpness)
    if (sheet.width !== width || sheet.height !== height) {
      sheet.width = width
      sheet.height = height
      sheet.getContext('2d')!.drawImage(image, 0, 0, width, height)
    }
    const size = at.scale / sharpness
    ctx.save()
    ctx.globalAlpha = strength
    ctx.translate(at.x + sight.x * at.scale, at.y + sight.y * at.scale)
    ctx.rotate((((sight.rocks ?? 0) * Math.PI) / 180) * Math.sin(daze.time * 2.2 + sight.x))
    ctx.drawImage(sheet, (-width / 2) * size, -height * size, width * size, height * size)
    ctx.restore()
  }

  private prepare(layer: Layer, view: View) {
    const reach = view.reach(layer.depth)
    const width = reach.right - reach.left
    const height = reach.bottom - reach.top
    const sharpness = Math.min(reach.scale * this.ratio, Math.sqrt(MOST_PIXELS / (width * height)))
    layer.left = reach.left
    layer.top = reach.top
    layer.sharpness = sharpness
    layer.sheet.width = Math.floor(width * sharpness)
    layer.sheet.height = Math.floor(height * sharpness)
    layer.sheet
      .getContext('2d')!
      .drawImage(
        layer.image,
        (FRAME.left - reach.left) * sharpness,
        (FRAME.top - reach.top) * sharpness,
        FRAME.width * sharpness,
        FRAME.height * sharpness,
      )
  }
}
