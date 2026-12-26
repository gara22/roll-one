import type { Doorway } from '../doorway'
import type { Point } from '../maths'
import { TEXTS } from '../texts'
import type { View } from '../view'
import { INK, type Ink } from './ink'

const WOOD = '#8a4a2a'
const PANEL = '#73391f'
const BRASS = '#e8b13d'
/** What shines through the window in the door. */
const NIGHT = '#262c66'
const WARMTH = '#ffcf7a'

/**
 * The door to and from Outside. It comes at the player until it fills the screen, and then swings
 * away. A wide screen gets a double one. `still` lets it fade instead, for people who asked for less
 * motion.
 */
export function drawDoor(ink: Ink, view: View, door: Doorway, still: boolean) {
  const { ctx } = ink
  const { near, ajar } = door
  const turn = still ? 0 : (ajar * ajar * Math.PI) / 2
  if (Math.cos(turn) < 0.02) return
  const size = still ? 1 : 0.12 + 0.88 * near ** 2.4
  ctx.save()
  ctx.globalAlpha = still ? (near < 1 ? near : 1 - ajar) : 1
  if (view.width > view.height) for (const side of [-1, 1] as const) drawLeaf(ink, view, door, side, 0.5, size, turn)
  else drawLeaf(ink, view, door, -1, 1, size, turn)
  ctx.restore()
}

/** One leaf, with its hinges on the left (-1) or the right (1). `part` is how much of the door it is. */
function drawLeaf(ink: Ink, { width, height, jolt }: View, { leadsOut }: Doorway, side: -1 | 1, part: number, size: number, turn: number) {
  const { ctx } = ink
  // A little larger than the screen, so that a bump does not show what is behind it.
  const wide = width * 1.12
  const high = height * 1.12
  const flat = Math.cos(turn) * part
  /** From places on the leaf, each from 0 to 1 and counted from the hinges, to the screen. */
  const at = (u: number, v: number): Point => ({
    x: width / 2 - side * (u * flat - 0.5) * wide * size + jolt.x * 2,
    y: height / 2 + (v - 0.5) * high * size * (1 - 0.38 * u * Math.sin(turn)) + jolt.y * 2,
  })
  const board = (from: number, top: number, to: number, bottom: number, fill: string, outline?: number) =>
    ink.polygon([at(from, top), at(to, top), at(to, bottom), at(from, bottom)], fill, outline)

  board(0, 0, 1, 1, WOOD, 6)
  for (const u of [0.22, 0.41, 0.6, 0.79]) ink.line([at(u, 0), at(u, 1)], 2 * ink.unit, 'rgba(43, 15, 10, 0.28)')
  board(0.24, 0.14, 0.76, 0.43, PANEL, 5)
  board(0.28, 0.163, 0.72, 0.407, leadsOut ? NIGHT : WARMTH, 4)
  // The light on the glass.
  ink.polygon([at(0.34, 0.163), at(0.43, 0.163), at(0.36, 0.407), at(0.28, 0.407), at(0.28, 0.33)], 'rgba(255, 255, 255, 0.16)', 0)
  ink.line([at(0.5, 0.163), at(0.5, 0.407)], 9 * ink.unit * size, INK)
  board(0.24, 0.66, 0.76, 0.86, PANEL, 5)
  ink.limb([at(0.86, 0.47), at(0.86, 0.62)], 15 * ink.unit * size, BRASS)

  board(0.31, 0.5, 0.69, 0.58, '#fff8ea', 4)
  const sign = at(0.5, 0.54)
  ctx.save()
  ctx.translate(sign.x, sign.y)
  ctx.scale(size * Math.cos(turn), size)
  ctx.font = `${Math.min(high * 0.058, wide * part * 0.085)}px "Titan One", system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#b3261a'
  ctx.fillText(leadsOut ? TEXTS.push : TEXTS.pull, 0, 0)
  ctx.restore()
}
