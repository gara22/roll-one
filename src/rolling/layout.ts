import type { Point } from '../maths'

/**
 * Where things lie on the table while Rolling. Units are table units: x runs to the right, y runs
 * towards the player, and the paper is 300 wide.
 */
export const PAPER = { x: 50, y: 170, width: 300, depth: 195 }

export const PACKET = { x: 35, y: 62, width: 330, depth: 95 }

/** Where the sheet's far edge is before it is pulled, still inside the packet. */
export const SHEET_START = 78

/** How far to pull until the sheet comes out. */
export const PULL_LENGTH = 132

/** How far the roll travels from the near edge. It stops short of the glue, which must stay in sight. */
export const ROLL_TRAVEL = PAPER.depth - 56

export const FILTER = { length: 32, radius: 8 }
export const FILTER_START: Point = { x: 200, y: 418 }

/** Where the filter sits when it snaps to the left end. */
export const FILTER_HOME_X = PAPER.x + 16

/** Fewest strands before the paper can be rolled. */
export const ENOUGH_STRANDS = 12

export const isOnPaper = ({ x, y }: Point) =>
  x > PAPER.x && x < PAPER.x + PAPER.width && y > PAPER.y && y < PAPER.y + PAPER.depth
