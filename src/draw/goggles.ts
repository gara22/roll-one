import type { HandLook } from '../character'
import { mix, type Point } from '../maths'
import type { View } from '../view'
import { drawArm, drawWrist } from './hands'
import { INK, type Ink } from './ink'

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * The player's own hands around their eyes, upside down: thumb and forefinger make a ring, the other
 * fingers point down, and the elbows are up in the air. `raised` is how far they are there, from 0 to 1.
 */
export function drawGoggles(ink: Ink, view: View, look: HandLook, raised: number) {
  if (!raised) return
  const { ctx } = ink
  const { width, height } = view
  const there = smooth(raised)
  const radius = Math.min(width * 0.165, height * 0.27)
  const thick = radius * 0.34
  /** The middle of a ring. The hands come from above and from the sides. */
  const ring = (side: number): Point => ({
    x: width / 2 + side * (radius * 1.13 + (1 - there) * (width / 2 + radius)),
    y: height * 0.44 - (1 - there) * height * 0.3,
  })

  // So close to the eyes, everything around the rings is dark.
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  for (const side of [-1, 1]) {
    const { x, y } = ring(side)
    ctx.moveTo(x + radius, y)
    ctx.arc(x, y, radius, 0, Math.PI * 2)
  }
  ctx.fillStyle = `rgba(43, 15, 10, ${0.62 * there})`
  ctx.fill('evenodd')

  for (const side of [-1, 1]) {
    const middle = ring(side)
    const at = (x: number, y: number): Point => ({ x: middle.x + side * x * radius, y: middle.y + y * radius })
    const palm = at(1.42, -0.5)
    const arm = { palm, elbow: at(4.4, -3.1), width: 1.25 * radius }
    drawArm(ink, look, arm)
    // The three fingers that are not needed.
    for (const [x, y] of [[1.62, 1.35], [1.36, 1.62], [1.05, 1.74]] as const) ink.limb([at(1.35, -0.1), at(x + 0.08, y * 0.5), at(x, y)], thick, look.skin)
    ink.shape(() => ctx.ellipse(palm.x, palm.y, 0.52 * radius, 0.72 * radius, side * 0.5, 0, 7), look.skin)
    drawWrist(ink, look, arm)
    // The ring: the thumb below and the forefinger above meet at the nose.
    const bow = (from: number, to: number) => Array.from({ length: 17 }, (_, i) => {
      const angle = mix(from, to, i / 16)
      return at(Math.cos(angle) * 1.14, Math.sin(angle) * 1.14)
    })
    const [thumb, finger] = [bow(0.1, 2.95), bow(-0.1, -2.95)]
    ink.limb(thumb, thick * 1.08, look.skin)
    ink.limb(finger, thick, look.skin)
    // Without the outline in between, so that both belong to the hand.
    ink.line(bow(0.55, -0.75), thick - 1, look.skin)
    ink.line([at(1.4, -0.5), at(1.2, 0)], thick - 1, look.skin)
    // Creases at the knuckles.
    for (const angle of [-1.25, -2.05, 1.7]) {
      const crease = [1.05, 1.2].map((far) => at(Math.cos(angle) * far, Math.sin(angle) * far))
      ink.line(crease, 0.03 * radius, look.stain)
    }
    // Where the thumb touches the forefinger.
    ink.line([at(-1.3, 0), at(-1.0, 0)], 3 * ink.unit, INK)
  }
}
