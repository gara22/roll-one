import type { Vehicle } from '../places/place'
import type { View } from '../view'

/** The light of a vehicle that sweeps over the player. It moves ahead of the vehicle and faster. */
export function drawHeadlights(ctx: CanvasRenderingContext2D, view: View, { vehicle, x }: { vehicle: Vehicle; x: number }) {
  const { width, height, unit } = view
  const ahead = vehicle.towards === 'right' ? 1 : -1
  const at = (x + ahead * 160) * unit * 1.7
  // Strongest right in front, and gone at the edges.
  const strength = 1 - Math.abs(at) / (width * 0.9)
  if (strength <= 0) return
  const middle = width / 2 + at
  ctx.fillStyle = `rgba(255, 243, 190, ${0.17 * strength})`
  for (const wide of [0.34, 0.17]) {
    const top = middle + ahead * 0.12 * height
    ctx.beginPath()
    ctx.moveTo(top - wide * height * 0.4, 0)
    ctx.lineTo(top + wide * height * 0.4, 0)
    ctx.lineTo(middle + wide * height, height)
    ctx.lineTo(middle - wide * height, height)
    ctx.fill()
  }
}
