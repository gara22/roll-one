import type { Lesson } from './rolling/lesson'

/** Everything the player reads that does not come from a Character. */
export const TEXTS = {
  startRolling: 'Mehet a sodrás',
  rollAnother: 'Sodrok még egyet',
}

/** The one big word next to the hand that shows a move. */
export const MOVE_WORDS: Record<Lesson, string> = {
  paper: 'Húzd!',
  filter: 'Tedd be!',
  tobacco: 'Szórd!',
  roll: 'Sodord!',
  lick: 'Nyald!',
}
