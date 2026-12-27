import type { Daze } from '../daze'
import type { Point } from '../maths'
import type { Files, Layer, Mirage, Scenery, Sight } from '../places/place'
import type { Placement, View } from '../view'
import { INK } from './ink'

/**
 * Every picture of a Place shows this part of the world, in units. The middle of the table is at
 * 0, 0, so the size of the file itself does not matter, only its proportions.
 */
const FRAME = { left: -1450, top: -1500, width: 2900, height: 2150 }

/** From back to front, with how much of the view's movement each one follows. */
const DEPTHS: Record<Layer, number> = { far: 0.75, middle: 0.88, near: 1 }
export const LAYERS = Object.keys(DEPTHS) as Layer[]
export const MIDDLE_DEPTH = DEPTHS.middle

/** Phones refuse to draw on canvases with more pixels than this. */
const MOST_PIXELS = 16_000_000

/** A small picture at the size of this screen. */
interface Piece {
  image: HTMLImageElement
  sheet: HTMLCanvasElement
}

/** The three large pictures of a Scenery. */
export type Layers = Record<Layer, HTMLImageElement>

/** The picture files of a Scenery. */
interface Loaded {
  layers: Layers
  mirages: Record<string, Piece>
  figures: Record<string, Piece>
}

/** A layer at the size of this screen, because drawing an SVG file every frame is slow. */
interface Sheet {
  canvas: HTMLCanvasElement
  left: number
  top: number
  /** Pixels on the sheet per unit, or 0 while it still has to be drawn. */
  sharpness: number
  /** The first row with anything on it, and the first from which on nothing shows through. */
  begins: number
  covers: number
}

/** Draws one of the large pictures straight from its file. This is slow. One that failed to load is left out. */
export function drawPicture(ctx: CanvasRenderingContext2D, image: HTMLImageElement, { x, y, scale }: Placement) {
  if (!image.naturalWidth) return
  ctx.drawImage(image, x + FRAME.left * scale, y + FRAME.top * scale, FRAME.width * scale, FRAME.height * scale)
}

/** Where on the screen a spot in one of the pictures is. */
export function spotOn(view: View, { layer, x, y }: Omit<Sight, 'picture'>): Point {
  const at = view.layer(DEPTHS[layer])
  return { x: at.x + x * at.scale, y: at.y + y * at.scale }
}

/** The pictures of where the player is, one behind the other. They include the table. */
export class Backdrop {
  private scenery: Scenery | null = null
  private loaded: Loaded | null = null
  private readonly files = new Map<Scenery, Loaded>()
  // Used for every Scenery in turn, because phones allow only so much canvas.
  private readonly sheets = Object.fromEntries(
    LAYERS.map((layer) => [layer, { canvas: document.createElement('canvas'), left: 0, top: 0, sharpness: 0, begins: 0, covers: 0 }]),
  ) as Record<Layer, Sheet>
  private ratio = 1
  /** The layers put together for the current view, which stands still most of the time. */
  private readonly still = document.createElement('canvas')
  private stillView = ''
  private lastView = ''

  show(scenery: Scenery) {
    if (scenery === this.scenery) return
    this.scenery = scenery
    this.loaded = this.load(scenery)
    this.forget()
  }

  /** Fetches the pictures of a Scenery, so that it can be shown at once later on. */
  load(scenery: Scenery) {
    const known = this.files.get(scenery)
    if (known) return known
    const image = (file: string) => Object.assign(new Image(), { src: file })
    const pieces = (files: Files) =>
      Object.fromEntries(Object.entries(files).map(([name, file]) => [name, { image: image(file), sheet: document.createElement('canvas') }]))
    const { far, middle, near } = scenery.pictures
    const loaded: Loaded = {
      layers: { far: image(far), middle: image(middle), near: image(near) },
      mirages: pieces(scenery.miragePictures),
      figures: pieces(scenery.figurePictures),
    }
    this.files.set(scenery, loaded)
    return loaded
  }

  /** Call when the screen changes. `ratio` is the number of screen pixels per CSS pixel. */
  refit(ratio: number) {
    this.ratio = ratio
    this.forget()
  }

  /** Does a part of the slow work of showing a new Scenery. Returns whether all of it is done. */
  prepare(view: View) {
    if (!this.isLoaded) return false
    const next = LAYERS.find((layer) => !this.sheets[layer].sharpness)
    if (next) this.fill(next, view)
    return !next
  }

  /** `figures` are what comes and goes in the pictures, from back to front. */
  draw(ctx: CanvasRenderingContext2D, view: View, daze: Daze, figures: Sight[]) {
    // All at once, so the Place does not appear in pieces.
    if (!this.isLoaded) {
      ctx.fillStyle = this.scenery?.colour ?? INK
      ctx.fillRect(0, 0, view.width, view.height)
      return
    }
    const { x, y, scale } = view.layer(1)
    // To a twentieth of a pixel, because the view never quite stops easing.
    const { silliness, longing } = daze
    const rocking = silliness > 0 ? daze.time * 50 : 0
    const seen = figures.filter((figure) => this.isInSight(view, figure))
    const looking =
      [x * 20, y * 20, scale * 20_000, view.swayBehind * 20, silliness * 50, longing * 50, rocking].map(Math.round).join() +
      seen.map((figure) => `${figure.picture} ${Math.round(figure.x * 20)}`).join()
    const moving = looking !== this.lastView
    this.lastView = looking
    // While the view moves, keeping the result would only cost an extra copy.
    if (moving) return this.compose(ctx, view, daze, seen)
    if (looking !== this.stillView) {
      const { still, ratio } = this
      still.width = Math.round(view.width * ratio)
      still.height = Math.round(view.height * ratio)
      const sheet = still.getContext('2d')!
      sheet.setTransform(ratio, 0, 0, ratio, 0, 0)
      this.compose(sheet, view, daze, seen)
      this.stillView = looking
    }
    ctx.drawImage(this.still, 0, 0, view.width, view.height)
  }

  /** Draws one figure on top of whatever has been drawn already. */
  drawFigure(ctx: CanvasRenderingContext2D, view: View, figure: Sight) {
    const piece = this.loaded?.figures[figure.picture]
    if (piece) this.drawPiece(ctx, piece, figure, this.sheets[figure.layer].sharpness, view.layer(DEPTHS[figure.layer]))
  }

  private get isLoaded() {
    return this.loaded !== null && LAYERS.every((layer) => this.loaded!.layers[layer].complete)
  }

  private forget() {
    for (const layer of LAYERS) this.sheets[layer].sharpness = 0
    this.stillView = this.lastView = ''
  }

  private isInSight(view: View, figure: Sight) {
    const image = this.loaded!.figures[figure.picture]?.image
    if (!image?.complete) return false
    const { x } = spotOn(view, figure)
    const half = (image.naturalWidth / 2) * view.layer(1).scale
    return x > -half && x < view.width + half
  }

  private compose(ctx: CanvasRenderingContext2D, view: View, daze: Daze, figures: Sight[]) {
    ctx.fillStyle = this.scenery?.colour ?? INK
    ctx.fillRect(0, 0, view.width, view.height)
    const { mirages } = this.loaded!
    for (const layer of LAYERS) if (!this.sheets[layer].sharpness) this.fill(layer, view)
    const whole = (value: number) => Math.round(value * this.ratio) / this.ratio
    const placed = LAYERS.map((layer) => {
      const at = view.layer(DEPTHS[layer])
      const { left, top, sharpness } = this.sheets[layer]
      const zoom = at.scale / sharpness
      return { layer, at, zoom, sheet: this.sheets[layer], x: whole(at.x + left * at.scale), y: whole(at.y + top * at.scale) }
    })
    placed.forEach(({ layer, at, zoom, sheet, x, y }, i) => {
      // What lies under a picture in front of it need not be drawn.
      const end = Math.min(view.height, ...placed.slice(i + 1).map((front) => front.y + front.sheet.covers * front.zoom))
      // Only the part in sight, on whole pixels: a straight copy is much faster than a blended one.
      const cut = { x: Math.max(0, Math.floor(-x / zoom)), y: Math.max(sheet.begins, Math.floor(-y / zoom)) }
      const width = Math.min(sheet.canvas.width - cut.x, Math.ceil(view.width / zoom) + 2)
      const height = Math.min(sheet.canvas.height, Math.ceil((end - y) / zoom) + 2) - cut.y
      // A picture that failed to load is left out; the game works without it.
      if (this.loaded!.layers[layer].naturalWidth && width > 0 && height > 0)
        ctx.drawImage(sheet.canvas, cut.x, cut.y, width, height, x + cut.x * zoom, y + cut.y * zoom, width * zoom, height * zoom)
      for (const mirage of this.scenery!.mirages) if (mirage.layer === layer) this.drawMirage(ctx, mirages[mirage.picture]!, mirage, at, daze)
      for (const figure of figures) if (figure.layer === layer) this.drawFigure(ctx, view, figure)
    })
  }

  private drawMirage(ctx: CanvasRenderingContext2D, piece: Piece, mirage: Mirage, at: Placement, daze: Daze) {
    const strength = mirage.when === 'drunk' ? daze.silliness : daze.longing
    if (!strength) return
    const swing = daze.time * 2.2 + mirage.x
    const angle = (((mirage.rocks ?? 0) * Math.PI) / 180) * Math.sin(swing)
    // Lands as it leans over to the other side, so it seems to step from foot to foot.
    const foot = { x: mirage.x, y: mirage.y - (mirage.hops ?? 0) * Math.abs(Math.cos(swing)) }
    ctx.globalAlpha = strength
    this.drawPiece(ctx, piece, foot, this.sheets[mirage.layer].sharpness, at, angle)
    ctx.globalAlpha = 1
  }

  private drawPiece(ctx: CanvasRenderingContext2D, { image, sheet }: Piece, foot: Point, sharpness: number, at: Placement, angle = 0) {
    // Not worth waiting for: it appears once it is ready.
    if (!sharpness || !image.complete || !image.naturalWidth) return
    const width = Math.ceil(image.naturalWidth * sharpness)
    const height = Math.ceil(image.naturalHeight * sharpness)
    if (sheet.width !== width || sheet.height !== height) {
      sheet.width = width
      sheet.height = height
      sheet.getContext('2d')!.drawImage(image, 0, 0, width, height)
    }
    const size = at.scale / sharpness
    ctx.save()
    ctx.translate(at.x + foot.x * at.scale, at.y + foot.y * at.scale)
    ctx.rotate(angle)
    ctx.drawImage(sheet, (-width / 2) * size, -height * size, width * size, height * size)
    ctx.restore()
  }

  /** Draws the picture of a layer on its sheet. */
  private fill(layer: Layer, view: View) {
    const sheet = this.sheets[layer]
    const reach = view.reach(DEPTHS[layer])
    const width = reach.right - reach.left
    const height = reach.bottom - reach.top
    const sharpness = Math.min(reach.scale * this.ratio, Math.sqrt(MOST_PIXELS / (width * height)))
    sheet.left = reach.left
    sheet.top = reach.top
    sheet.sharpness = sharpness
    sheet.canvas.width = Math.floor(width * sharpness)
    sheet.canvas.height = Math.floor(height * sharpness)
    const image = this.loaded!.layers[layer]
    drawPicture(sheet.canvas.getContext('2d')!, image, { x: -reach.left * sharpness, y: -reach.top * sharpness, scale: sharpness })
    Object.assign(sheet, measure(sheet.canvas))
  }
}

/** Finds out which rows of a sheet are empty at the top and full at the bottom, on a tiny copy of it. */
function measure(canvas: HTMLCanvasElement) {
  const [columns, rows] = [96, 160]
  const tiny = document.createElement('canvas')
  tiny.width = columns
  tiny.height = rows
  const ctx = tiny.getContext('2d', { willReadFrequently: true })!
  // Every pixel counts, so that a thin line is not missed.
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, 0, 0, columns, rows)
  const { data } = ctx.getImageData(0, 0, columns, rows)
  const row = (y: number) => Array.from({ length: columns }, (_, x) => data[(y * columns + x) * 4 + 3]!)
  let first = 0
  while (first < rows && row(first).every((alpha) => alpha === 0)) first++
  let full = rows
  while (full > 0 && row(full - 1).every((alpha) => alpha === 255)) full--
  // One row of the copy to spare on each side.
  return { begins: Math.floor((Math.max(0, first - 1) / rows) * canvas.height), covers: Math.ceil((Math.min(rows, full + 1) / rows) * canvas.height) }
}
