import { noise, type Point } from '../maths'

export const INK = '#2b0f0a'

/** The pen: dark outlines that wobble slightly, like a hand-drawn cartoon. Sizes are in pixels. */
export class Ink {
  readonly ctx: CanvasRenderingContext2D
  /** Pixels per unit; outlines grow with it. */
  unit = 1
  /** Seconds, for whatever moves or blinks by itself. A picture that stands still is drawn at 0. */
  time = 0
  private redraw = 0

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx
  }

  /** Call at the start of every frame. */
  begin(unit: number, time: number) {
    this.unit = unit
    this.time = time
    this.redraw = Math.floor(time * 6)
    this.ctx.lineCap = this.ctx.lineJoin = 'round'
  }

  /** Matches a canvas on the page to its size there. Returns that size, or null while it has none. */
  fit() {
    const { canvas } = this.ctx
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return null
    const ratio = Math.min(2, window.devicePixelRatio)
    const width = Math.round(clientWidth * ratio)
    const height = Math.round(clientHeight * ratio)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    return { width: clientWidth, height: clientHeight }
  }

  /** Moves a point a little, differently a few times a second. */
  wobble(point: Point, seed: number, amount = 1): Point {
    return {
      x: point.x + (noise(seed * 7 + this.redraw * 31) - 0.5) * 2.4 * amount * this.unit,
      y: point.y + (noise(seed * 13 + this.redraw * 17) - 0.5) * 2.4 * amount * this.unit,
    }
  }

  line(points: Point[], width: number, colour: string) {
    const { ctx } = this
    ctx.beginPath()
    for (const point of points) ctx.lineTo(point.x, point.y)
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke()
  }

  /** Fills a path and outlines it. An `outline` of 0 leaves the edge bare. */
  shape(path: () => void, fill: string, outline = 3.2) {
    const { ctx } = this
    ctx.beginPath()
    path()
    ctx.fillStyle = fill
    ctx.fill()
    if (!outline) return
    ctx.lineWidth = outline * this.unit
    ctx.strokeStyle = INK
    ctx.stroke()
  }

  polygon(points: Point[], fill: string, outline?: number) {
    this.shape(
      () => {
        for (const point of points) this.ctx.lineTo(point.x, point.y)
        this.ctx.closePath()
      },
      fill,
      outline,
    )
  }

  /** A thick outlined stroke: fingers, arms, handles. */
  limb(points: Point[], width: number, colour: string) {
    this.line(points, width + 6.5 * this.unit, INK)
    this.line(points, width, colour)
  }

  /** One curly strand of tobacco. */
  strand(x: number, y: number, angle: number, length: number, colour: string, width = 2.4 * this.unit) {
    const { ctx } = this
    const dx = (Math.cos(angle) * length) / 2
    const dy = (Math.sin(angle) * length) / 2
    ctx.beginPath()
    ctx.moveTo(x - dx, y - dy)
    ctx.quadraticCurveTo(x + dy * 0.5, y - dx * 0.5, x + dx, y + dy)
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke()
  }

  /** Draws in a frame of its own, moved to a place and turned. */
  inside(at: Point, angle: number, draw: () => void) {
    this.ctx.save()
    this.ctx.translate(at.x, at.y)
    this.ctx.rotate(angle)
    draw()
    this.ctx.restore()
  }
}
