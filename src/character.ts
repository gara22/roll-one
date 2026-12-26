import type { Lesson } from './rolling/lesson'
import { type Bag, BORROWER_BAG, VETERAN_BAG } from './supplies'
import { BORROWER_COMMENTS, type Comments, VETERAN_COMMENTS } from './verdict/comments'

/** How a Character's hands and sleeves are drawn. */
export interface HandLook {
  skin: string
  nail: string
  /** Colour of the smoking fingers' tips. */
  stain: string
  sleeve: string
  sleeveFold: string
  cuff: string
  /** A chewed cuff has a ragged edge and hangs over the hand. */
  cuffStyle: 'neat' | 'chewed'
  zip: string | null
  ring: string | null
}

export interface Character {
  /** What the browser remembers. Different for everyone. */
  id: string
  name: string
  /** One line about them, for whoever is choosing. */
  about: string
  /** Stripes behind their hands on the choosing screen. */
  colours: [string, string]
  hands: HandLook
  bag: Bag
  bagLook: { colour: string; pocket: string; stitches: string }
  /**
   * What they say when their Bag opens and when no filter is wanted, while teaching each move, on how to smoke and drink (by touch or with keys and
   * mouse), and when the cigarette is gone.
   */
  lines: Record<'bag' | 'noFilter' | Lesson | 'smokeByTouch' | 'smokeByKeys' | 'over', string>
  /** What they say about the finished cigarette. */
  comments: Comments
}

export const VETERAN: Character = {
  id: 'veteran',
  name: 'A Veterán',
  about: '1987 óta sodor. Semmi sem hatja meg.',
  colours: ['#c47a45', '#b5673a'],
  hands: {
    skin: '#d98f62',
    nail: '#ffe3cd',
    stain: '#c9862f',
    sleeve: '#4b2d22',
    sleeveFold: '#2e1a13',
    cuff: '#5d3a2c',
    cuffStyle: 'neat',
    zip: '#cfd3d6',
    ring: '#ffcf4a',
  },
  bag: VETERAN_BAG,
  bagLook: { colour: '#5d3420', pocket: '#96603a', stitches: '#e0b070' },
  lines: {
    bag: 'Válassz. Az öngyújtó nálam marad.',
    noFilter: 'Filter nélkül. Végre egy felnőtt.',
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

export const BORROWER: Character = {
  id: 'borrower',
  name: 'A Lejmoló',
  about: 'Sosincs saját cigije. Majd megadja.',
  colours: ['#4f8f86', '#447f77'],
  hands: {
    skin: '#f7bd98',
    nail: '#ffe3cd',
    stain: '#e79f78',
    sleeve: '#8e9bc9',
    sleeveFold: '#6f7bab',
    cuff: '#9dabd8',
    cuffStyle: 'chewed',
    zip: null,
    ring: null,
  },
  bag: BORROWER_BAG,
  bagLook: { colour: '#5a6595', pocket: '#8e9bc9', stitches: '#d7ddf5' },
  lines: {
    bag: 'Vegyél, amit találsz. Egyik se az enyém.',
    noFilter: 'Nem kell filter? Akkor azt elteszem.',
    paper: 'Húzz ki egyet lefelé. Majd megadom.',
    filter: 'Tedd be a filtert a bal végére. A földön volt, de jó az.',
    tobacco: 'Szórj rá dohányt. Lehet a tiédből?',
    roll: 'Dörzsöld fel-le, aztán told fel. Asszem.',
    lick: 'Nyald végig a szélét. Bocsi.',
    smokeByTouch: 'Bal oldalt cigi, jobb oldalt sör. Tartsd nyomva. Én csak egy slukkot kérek.',
    smokeByKeys: 'F vagy bal gomb: cigi. J vagy jobb gomb: sör. Tartsd nyomva, mintha a tiéd lenne.',
    over: 'Máris vége? Sodorj még egyet, ezt alig éreztem.',
  },
  comments: BORROWER_COMMENTS,
}

/** Everyone the player can choose to be, in the order they are offered. */
export const CHARACTERS: Record<string, Character> = Object.fromEntries(
  [VETERAN, BORROWER].map((character) => [character.id, character]),
)
