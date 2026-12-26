import type { Lesson } from './rolling/lesson'
import { type Comments, VETERAN_COMMENTS } from './verdict/comments'

/** How a Character's hands and sleeves are drawn. */
export interface HandLook {
  skin: string
  nail: string
  /** Colour of the smoking fingers' tips. */
  stain: string
  sleeve: string
  sleeveFold: string
  cuff: string
  ring: string | null
}

export interface Character {
  name: string
  hands: HandLook
  /**
   * What they say while teaching each move, on how to smoke and drink (by touch or with keys and
   * mouse), and when the cigarette is gone.
   */
  lines: Record<Lesson | 'smokeByTouch' | 'smokeByKeys' | 'over', string>
  /** What they say about the finished cigarette. */
  comments: Comments
}

export const VETERAN: Character = {
  name: 'A Veterán',
  hands: {
    skin: '#d98f62',
    nail: '#ffe3cd',
    stain: '#c9862f',
    sleeve: '#4b2d22',
    sleeveFold: '#2e1a13',
    cuff: '#5d3a2c',
    ring: '#ffcf4a',
  },
  lines: {
    paper: 'Húzd ki a papírt. Lefelé. Lassan.',
    filter: 'Tedd be a filtert a bal végére. Ha nagyon muszáj.',
    tobacco: 'Szórd bele a dohányt. Egyenletesen.',
    roll: 'Dörzsöld fel-le, aztán told fel. 1987 óta így megy.',
    lick: 'Nyald végig. Ne nézz közben rám.',
    smokeByTouch: 'Bal oldalt cigi, jobb oldalt sör. Nyomva kell tartani.',
    smokeByKeys: 'F vagy bal gomb: cigi. J vagy jobb gomb: sör. Nyomva kell tartani.',
    over: 'Ennyi volt. Sodorhatod a következőt.',
  },
  comments: VETERAN_COMMENTS,
}
