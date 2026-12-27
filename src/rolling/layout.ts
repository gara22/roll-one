import { FILTER_END, FILTER_PART } from '../cigarette'
import type { Point } from '../maths'

/**
 * Where things lie on the table while Rolling. Units are table units: x runs to the right, y runs
 * towards the player. The paper is about as large next to the hands as a regular one, not a long one.
 */
export const PAPER = { x: 90, y: 188, width: 220, depth: 150 }

export const PACKET = { x: 78, y: 98, width: 244, depth: 78 }

/** Where the sheet's far edge is before it is pulled, still inside the packet. */
export const SHEET_START = 112

/** How far to pull until the sheet comes out. */
export const PULL_LENGTH = 104

/** How far the roll travels from the near edge. It stops short of the glue, which must stay in sight. */
export const ROLL_TRAVEL = PAPER.depth - 50

export const FILTER = { length: PAPER.width * FILTER_PART, radius: 8 }
export const FILTER_START: Point = { x: 200, y: 396 }

/** Where the filter sits when it snaps to the left end: level with the edge of the paper. */
export const FILTER_HOME_X = PAPER.x + FILTER.length / 2

/** A filter to the left of this is at the mouth end, where it belongs. */
export const FILTER_EDGE = PAPER.x + PAPER.width * FILTER_END

/** Fewest strands before the paper can be rolled. */
export const ENOUGH_STRANDS = 12

export const isOnPaper = ({ x, y }: Point) =>
  x > PAPER.x && x < PAPER.x + PAPER.width && y > PAPER.y && y < PAPER.y + PAPER.depth
