import type { MouthEvent } from './mouth/mouth'
import type { Grade } from './round'
import type { Lesson } from './rolling/lesson'

/** Everything the player reads that does not come from a Character. */
export const TEXTS = {
  startRolling: 'Mehet a sodrás',
  lightUp: 'Rágyújtok',
  /** The button that sends the picture of the cigarette, and the message that goes with it. */
  send: 'Elküldöm',
  message: 'Te jössz.',
  /** Where the browser cannot send it: what to do on a computer and on a phone, and the buttons. */
  sendYourself: 'Innen nem megy el magától. Vidd át te.',
  holdPicture: 'Tartsd rajta az ujjad a képen, és mentsd el. Aztán küldd tovább.',
  download: 'Letöltöm',
  copy: 'Kimásolom',
  copied: 'Megvan. Illeszd be nekik.',
  notCopied: 'Nem jött össze. Inkább töltsd le.',
  /** When the first tap came too early. */
  tapAgain: 'Most lett kész. Nyomd meg még egyszer.',
  closePicture: 'Vissza',
  /** What the picture shows, for people who cannot see it. */
  picture: 'Fénykép a cigiről',
  putOut: 'Elnyomom',
  goOut: 'Kimegyek',
  goIn: 'Visszamegyek',
  /** On the door, seen from inside and from Outside. */
  push: 'TOLNI',
  pull: 'HÚZNI',
  /** The same button before and after the first cigarette at a table. */
  rollFirst: 'Sodrok egyet',
  rollAnother: 'Sodrok még egyet',
  anotherBeer: 'Még egyet!',
  orderShots: 'Egy kör felest!',
  /** The answers to a Pourer: yes, no, a no that is hard to get out, and the only other answer when there is no saying no. */
  acceptShot: 'Jöhet!',
  refuseShot: 'Most nem, köszi',
  refuseShyly: 'nem…',
  giveIn: 'Na jó…',
  /** While the player aims, and how to do it, until they have drunk their first. */
  drinkShot: 'Húzd le!',
  howToDrinkShot: 'Koppints, amikor középen jár!',
  howToDrinkShotByKeys: 'Kattints vagy szóköz, amikor középen jár!',
  /** What the lung in the corner shows, for people who cannot see it. */
  craving: 'Mennyire kell egy cigi',
  chooseAgain: 'Más hely, más ember',
  choosePlace: 'Hol ülünk le?',
  chooseCharacter: 'Choose your goblin',
  chooseItems: 'Miből sodorsz?',
  slots: { paper: 'Papír', filter: 'Filter', tobacco: 'Dohány', tekero: 'Tekerés' },
  byHand: 'kézzel',
  noFilter: 'nem kell',
  lighter: 'Öngyújtó',
  /** The button that closes the Bag. */
  useItems: 'Ezekből sodrok',
  /** On the Place and the Character of last time. */
  chosenLast: 'Múltkor ez volt',
  /** Small print above the title on the stamp. */
  stamp: 'Hatósági minősítés',
}

/** The one big word next to the hand that shows a move. */
export const MOVE_WORDS: Record<Lesson, string> = {
  paper: 'Húzd!',
  filter: 'Tedd be!',
  tobacco: 'Szórd!',
  roll: 'Sodord!',
  lick: 'Nyald!',
}

/** The same for turning the rollers of a tekerő. */
export const TURN_WORD = 'Tekerd!'

export interface SoundWord {
  text: string
  size: number
  /** Where it appears: units right of the middle, and part of the screen height from the top. */
  aside: number
  at: number
}

/** The loud words that go with smoking and drinking. */
export const SOUND_WORDS: Partial<Record<MouthEvent, SoundWord>> = {
  cough: { text: 'KÖHÖHÖ!', size: 54, aside: 0, at: 0.42 },
  splash: { text: 'PLACCS!', size: 44, aside: 40, at: 0.55 },
  ashTapped: { text: 'pöcc', size: 28, aside: -110, at: 0.36 },
  ashInBeer: { text: 'plutty', size: 36, aside: 50, at: 0.5 },
  spit: { text: 'ptü', size: 28, aside: 0, at: 0.68 },
  bubbles: { text: 'blblblbl', size: 36, aside: 50, at: 0.5 },
  burp: { text: 'BÖÖÖFF', size: 54, aside: 0, at: 0.4 },
  hiccup: { text: 'hukk', size: 32, aside: 60, at: 0.5 },
  drunkHiccup: { text: 'hukk', size: 30, aside: 90, at: 0.3 },
  empty: { text: 'üres', size: 34, aside: 60, at: 0.5 },
  smoked: { text: 'elfogyott', size: 30, aside: -60, at: 0.55 },
  burntFingers: { text: 'AÚ!', size: 54, aside: -60, at: 0.55 },
}

/** What comes out of whoever has drunk a Shot, the player's and a Friend's. */
export const SHOT_WORDS: Record<Grade, SoundWord> = {
  perfect: { text: 'Ááá!', size: 50, aside: 0, at: 0.44 },
  near: { text: 'brrr', size: 40, aside: 0, at: 0.46 },
  far: { text: 'köhh', size: 42, aside: 0, at: 0.46 },
  worst: { text: 'KÖHÖHÖ!', size: 56, aside: 0, at: 0.42 },
}

/** When a tekerő jams. */
export const JAM_WORD: SoundWord = { text: 'KRRCS!', size: 56, aside: 0, at: 0.42 }

/** When something is stepped on. */
export const STEP_WORD: SoundWord = { text: 'TOPP!', size: 50, aside: -40, at: 0.62 }

/** The loud words on the way through the door. */
export const DOOR_WORDS = {
  bump: { text: 'KOPP!', size: 60, aside: 0, at: 0.42 },
  cold: { text: 'brrr', size: 34, aside: -60, at: 0.6 },
} satisfies Record<string, SoundWord>
