import type { Daze } from '../daze'
import type { View } from '../view'

/**
 * Lays drunkenness over what has been drawn so far: a second picture next to the first, and warmer
 * colours. Whatever is drawn afterwards, such as the paper and the hands, stays sharp.
 */
export function drawHaze(ctx: CanvasRenderingContext2D, view: View, { double, warmth }: Daze) {
  const { width, height } = view
  if (double.strength > 0) {
    const x = double.x * view.unit
    const y = double.y * view.unit
    // A little larger, so that it still reaches every edge.
    const grow = 2 * Math.max(Math.abs(x) / width, Math.abs(y) / height)
    ctx.globalAlpha = 0.22 + double.strength * 0.2
    // Nobody sees the difference in a blur, but smoothing takes time.
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(ctx.canvas, x - (grow / 2) * width, y - (grow / 2) * height, width * (1 + grow), height * (1 + grow))
    ctx.imageSmoothingEnabled = true
    ctx.globalAlpha = 1
  }
  if (warmth > 0) {
    // Takes away blue and some green, which keeps the outlines dark.
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = `rgb(255, ${255 - 45 * warmth}, ${255 - 90 * warmth})`
    ctx.fillRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'
  }
}
