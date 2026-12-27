import type { Lesson } from './rolling/lesson'
import { type Portrait, portraitOf } from './portraits'
import { type Bag, BORROWER_BAG, KAREZS_BAG, KISRACZ_BAG, VETERAN_BAG } from './supplies'
import { BORROWER_COMMENTS, type Comments, KAREZS_COMMENTS, KISRACZ_COMMENTS, VETERAN_COMMENTS } from './verdict/comments'

/** How a Character's hands and arms are drawn. */
export interface HandLook {
  skin: string
  nail: string
  /** Colour of the smoking fingers' tips. */
  stain: string
  /** Null for bare forearms. */
  sleeve: Sleeve | null
  ring: string | null
}

export interface Sleeve {
  colour: string
  fold: string
  cuff: string
  /** A chewed cuff has a ragged edge and hangs over the hand. */
  cuffStyle: 'neat' | 'chewed'
  zip: string | null
}

export interface Character {
  /** What the browser remembers. Different for everyone. */
  id: string
  name: string
  /** One line about them, for whoever is choosing. */
  about: string
  /** Stripes behind them on the choosing screen. The first is also behind their Portrait everywhere else. */
  colours: [string, string]
  /** Their face, or null for somebody who only shows their hands. */
  portrait: Portrait | null
  hands: HandLook
  bag: Bag
  bagLook: { colour: string; pocket: string; stitches: string }
  /**
   * What they say when their Bag opens and when no filter is wanted, while teaching each move, on how to smoke and drink (by touch or with keys and
   * mouse), and when the cigarette is gone.
   */
  lines: Record<'bag' | 'noFilter' | Lesson | 'smokeByTouch' | 'smokeByKeys' | 'over', string>
  /**
   * What they say about going Outside: about beer in a plastic cup, coming out without a cigarette,
   * an empty cup, a cigarette that is gone there, and one that came back inside unfinished. Where beer
   * has to stay inside: how to smoke there (by touch or with keys and mouse), and what they say when they
   * reach for a beer and find nothing. They also go through `slur.ts`.
   */
  outside: Record<'plasticCup' | 'emptyHanded' | 'cupEmpty' | 'over' | 'unfinished' | 'smokeByTouch' | 'smokeByKeys' | 'noBeer', string>
  /**
   * What they say when a new beer comes: about the second one, the third and so on. The
   * last two are repeated in turns. They and `begging` also go through `slur.ts`.
   */
  rounds: string[]
  /** What they say when the Craving is full. */
  begging: string[]
  /** What they say about the finished cigarette. */
  comments: Comments
}

export const VETERAN: Character = {
  id: 'veteran',
  name: 'A Veterán',
  about: '1987 óta sodor. Semmi sem hatja meg.',
  colours: ['#c47a45', '#b5673a'],
  portrait: null,
  hands: {
    skin: '#d98f62',
    nail: '#ffe3cd',
    stain: '#c9862f',
    sleeve: { colour: '#4b2d22', fold: '#2e1a13', cuff: '#5d3a2c', cuffStyle: 'neat', zip: '#cfd3d6' },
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
  outside: {
    plasticCup: 'Műanyag pohár. Idáig jutottunk.',
    emptyHanded: 'Cigi nélkül jöttem ki. Ez a levegőzés. Nem ajánlom.',
    cupEmpty: 'Üres. A pult bent van.',
    over: 'Ennyi volt. Sodorni bent szoktunk.',
    unfinished: 'Elnyomtam. Kint folytatom, ahol abbahagytam.',
    smokeByTouch: 'Bal oldalt a cigi. Nyomva kell tartani. A sör bent maradt.',
    smokeByKeys: 'F vagy bal gomb: cigi. Nyomva kell tartani. A sör bent maradt.',
    noBeer: 'Sört nem lehet kihozni. Ezt is megértük.',
  },
  rounds: [
    'A második. Az elsőt csak kóstoltam.',
    'A harmadik. Innentől nem számolom.',
    'Ez hányadik? Ne mondd meg.',
    'Ezt már nem is én kértem. De vissza nem küldöm.',
    'Még ez az egy, aztán megyek. 1987 óta mondom.',
  ],
  begging: [
    'Egy cigit. Ez nem kérés. Közlöm.',
    'Nem remeg a kezem. Dobolok.',
    'Mindenhol cigit látok. Ez már nem a sör.',
    'Sose kértem senkitől. Most se kérek. Csak nézlek.',
  ],
  comments: VETERAN_COMMENTS,
}

export const BORROWER: Character = {
  id: 'borrower',
  name: 'A Lejmoló',
  about: 'Sosincs saját cigije. Majd megadja.',
  colours: ['#4f8f86', '#447f77'],
  portrait: null,
  hands: {
    skin: '#f7bd98',
    nail: '#ffe3cd',
    stain: '#e79f78',
    sleeve: { colour: '#8e9bc9', fold: '#6f7bab', cuff: '#9dabd8', cuffStyle: 'chewed', zip: null },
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
  outside: {
    plasticCup: 'Műanyag pohár. Ezt legalább hazavihetem.',
    emptyHanded: 'Kijöttem, hátha valaki megkínál.',
    cupEmpty: 'Kiürült. Bemész te, vagy menjek veled?',
    over: 'Máris vége? Bent sodrunk még egyet? Mármint te.',
    unfinished: 'Eltettem a maradékot. Az már félig az enyém.',
    smokeByTouch: 'Bal oldalt a cigi. Tartsd nyomva. A söröd bent maradt, szegény.',
    smokeByKeys: 'F vagy bal gomb: cigi. Tartsd nyomva. A söröd bent maradt, szegény.',
    noBeer: 'Sört nem engednek ki. Pedig szépen kértem.',
  },
  rounds: [
    'Ezt te állod, ugye? Egészség.',
    'A következőt én fizetem. Mindig a következőt.',
    'Felírattam a nevedre. Szép neved van.',
    'Az üres poharak a tieid. A teli az enyém.',
    'Ha összeöntöm az üresek alját, kijön még egy.',
  ],
  begging: [
    'Van egy cigid? Egy fél? Egy olyan, ami volt?',
    'Megadom. Most tényleg megadom. Csak adj egyet.',
    'Az ott nem egy cigi? És az?',
    'Szagold meg az ujjam. Van rajta még egy kicsi.',
  ],
  comments: BORROWER_COMMENTS,
}

/** A real person, who agreed to this. For now they talk like A Lejmoló, without what only fits that one. */
export const KAREZS: Character = {
  id: 'karezs',
  name: 'Karezs',
  about: 'Mindent hozott. Majdnem.',
  colours: ['#5fa8c4', '#529ab6'],
  portrait: portraitOf('karezs', { x: 62, y: 36, size: 276 }),
  hands: {
    skin: '#f3bd92',
    nail: '#ffe3cd',
    stain: '#dc9f78',
    sleeve: null,
    ring: null,
  },
  bag: KAREZS_BAG,
  bagLook: { colour: '#2f7a6d', pocket: '#69ad93', stitches: '#f7f0d2' },
  lines: {
    bag: 'Vegyél, amit találsz. Öngyújtó van, cigi nincs.',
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
  outside: {
    plasticCup: 'Műanyag pohár. Ezt legalább hazavihetem.',
    emptyHanded: 'Kijöttem, hátha valaki megkínál.',
    cupEmpty: 'Kiürült. Bemész te, vagy menjek veled?',
    over: 'Máris vége? Bent sodrunk még egyet? Mármint te.',
    unfinished: 'Eltettem a maradékot. Az már félig az enyém.',
    smokeByTouch: 'Bal oldalt a cigi. Tartsd nyomva. A söröd bent maradt, szegény.',
    smokeByKeys: 'F vagy bal gomb: cigi. Tartsd nyomva. A söröd bent maradt, szegény.',
    noBeer: 'Sört nem engednek ki. Pedig szépen kértem.',
  },
  rounds: [
    'Ezt te állod, ugye? Egészség.',
    'A következőt én fizetem. Mindig a következőt.',
    'Felírattam a nevedre. Szép neved van.',
    'Az üres poharak a tieid. A teli az enyém.',
    'Ha összeöntöm az üresek alját, kijön még egy.',
  ],
  begging: [
    'Van egy cigid? Egy fél? Egy olyan, ami volt?',
    'Megadom. Most tényleg megadom. Csak adj egyet.',
    'Az ott nem egy cigi? És az?',
    'Szagold meg az ujjam. Van rajta még egy kicsi.',
  ],
  comments: KAREZS_COMMENTS,
}

/** A real person, who agreed to this. For now they talk like A Veterán, without what only fits that one. */
export const KISRACZ: Character = {
  id: 'kisracz',
  name: 'Kisrácz',
  about: 'Nem ítélkezik. De látszik rajta.',
  colours: ['#d9a441', '#cf9836'],
  portrait: portraitOf('kisracz', { x: 62, y: 22, size: 280 }),
  hands: {
    skin: '#f2c19c',
    nail: '#ffe6d2',
    stain: '#dca37e',
    sleeve: null,
    ring: null,
  },
  bag: KISRACZ_BAG,
  // Like the strap across their chest in the Portrait.
  bagLook: { colour: '#5f321c', pocket: '#a5683a', stitches: '#e0b070' },
  lines: {
    bag: 'Válassz. Az öngyújtó nálam marad.',
    noFilter: 'Filter nélkül. Végre egy felnőtt.',
    paper: 'Húzd ki a papírt. Lefelé. Lassan.',
    filter: 'Tedd be a filtert a bal végére. Ha nagyon muszáj.',
    tobacco: 'Szórd bele a dohányt. Egyenletesen.',
    roll: 'Dörzsöld fel-le, aztán told fel. Nem bonyolult.',
    lick: 'Nyald végig. Ne nézz közben rám.',
    smokeByTouch: 'Bal oldalt cigi, jobb oldalt sör. Nyomva kell tartani.',
    smokeByKeys: 'F vagy bal gomb: cigi. J vagy jobb gomb: sör. Nyomva kell tartani.',
    over: 'Ennyi volt. Sodorhatod a következőt.',
  },
  outside: {
    plasticCup: 'Műanyag pohár. Idáig jutottunk.',
    emptyHanded: 'Cigi nélkül jöttem ki. Ez a levegőzés. Nem ajánlom.',
    cupEmpty: 'Üres. A pult bent van.',
    over: 'Ennyi volt. Sodorni bent szoktunk.',
    unfinished: 'Elnyomtam. Kint folytatom, ahol abbahagytam.',
    smokeByTouch: 'Bal oldalt a cigi. Nyomva kell tartani. A sör bent maradt.',
    smokeByKeys: 'F vagy bal gomb: cigi. Nyomva kell tartani. A sör bent maradt.',
    noBeer: 'Sört nem lehet kihozni. Ezt is megértük.',
  },
  rounds: [
    'A második. Az elsőt csak kóstoltam.',
    'A harmadik. Innentől nem számolom.',
    'Ez hányadik? Ne mondd meg.',
    'Ezt már nem is én kértem. De vissza nem küldöm.',
    'Még ez az egy, aztán megyek. Az előzőnél is ezt mondtam.',
  ],
  begging: [
    'Egy cigit. Ez nem kérés. Közlöm.',
    'Nem remeg a kezem. Dobolok.',
    'Mindenhol cigit látok. Ez már nem a sör.',
    'Sose kértem senkitől. Most se kérek. Csak nézlek.',
  ],
  comments: KISRACZ_COMMENTS,
}

/** Everyone the player can choose to be, in the order they are offered. */
export const CHARACTERS: Record<string, Character> = Object.fromEntries(
  [VETERAN, BORROWER, KAREZS, KISRACZ].map((character) => [character.id, character]),
)
