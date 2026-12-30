import type { Lesson } from './rolling/lesson'
import { type Portrait, portraitOf } from './portraits'
import type { Trick } from './trick'
import { type Bag, KAREZS_BAG, KISRACZ_BAG, PETER_UR_BAG } from './supplies'
import { type Comments, KAREZS_COMMENTS, KISRACZ_COMMENTS, PETER_UR_COMMENTS } from './verdict/comments'

/** How a Character's hands and arms are drawn. */
export interface HandLook {
  skin: string
  nail: string
  /** Colour of the smoking fingers' tips. */
  stain: string
}

export interface Character {
  /** What the browser remembers. Different for everyone. */
  id: string
  name: string
  /** One line about them, for whoever is choosing. */
  about: string
  /** Stripes behind them on the choosing screen. The first is also behind their Portrait everywhere else. */
  colours: [string, string]
  portrait: Portrait
  hands: HandLook
  bag: Bag
  bagLook: { colour: string; pocket: string; stitches: string }
  /** Their Party trick. Not everybody has one. */
  trick?: Trick
  /**
   * What they say when their Bag opens and when no filter is wanted, while teaching each move, on how to smoke and drink (by touch or with keys and
   * mouse), and when the cigarette is gone.
   */
  lines: Record<'bag' | 'noFilter' | Lesson | 'smokeByTouch' | 'smokeByKeys' | 'over', string>
  /**
   * What they say about going Outside: about beer in a plastic cup, coming out without a cigarette,
   * an empty cup, a cigarette that is gone there, and one that came back inside unfinished. Where beer
   * has to stay inside: how to smoke there (by touch or with keys and mouse), and what they say when they
   * want to drink there. They also go through `slur.ts`.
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

/** A real person, who agreed to this. For now they borrow whatever they can: these lines are not how they really talk. */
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

/** A real person, who agreed to this. For now they are hard to impress: these lines are not how they really talk. */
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

/** A real person, who agreed to this. All his lines, here and in his Bag and Verdicts, are plain placeholders until he gets a voice of his own. */
export const PETER_UR: Character = {
  id: 'peter-ur',
  name: 'Péter Úr',
  about: 'Kézzel sodor. Matricája is van.',
  colours: ['#8d78ad', '#816ca1'],
  portrait: portraitOf('peter-ur', { x: 58, y: 34, size: 284 }),
  hands: {
    skin: '#f4c4a4',
    nail: '#ffe8d9',
    stain: '#dea283',
  },
  bag: PETER_UR_BAG,
  // Like his strap and the print on his T-shirt.
  bagLook: { colour: '#26262c', pocket: '#4b4a55', stitches: '#d6e63c' },
  trick: 'goggles',
  lines: {
    bag: 'Válassz papírt, filtert és dohányt.',
    noFilter: 'Jó, akkor filter nélkül.',
    paper: 'Húzz ki egy papírt lefelé.',
    filter: 'Tedd a filtert a bal végére.',
    tobacco: 'Szórd rá a dohányt.',
    roll: 'Dörzsöld fel-le, aztán told fel.',
    lick: 'Nyald végig a szélét.',
    smokeByTouch: 'Bal oldalt cigi, jobb oldalt sör. Tartsd nyomva.',
    smokeByKeys: 'F vagy bal gomb: cigi. J vagy jobb gomb: sör. Tartsd nyomva.',
    over: 'Elfogyott. Jöhet a következő.',
  },
  outside: {
    plasticCup: 'Kint műanyag pohárból iszunk.',
    emptyHanded: 'Kijöttem, de nincs nálam cigi.',
    cupEmpty: 'Üres a pohár. Sör bent van.',
    over: 'Elfogyott. Bent sodrunk másikat.',
    unfinished: 'Ezt majd kint szívom végig.',
    smokeByTouch: 'Bal oldalt a cigi. Tartsd nyomva. A sör bent maradt.',
    smokeByKeys: 'F vagy bal gomb: cigi. Tartsd nyomva. A sör bent maradt.',
    noBeer: 'A sört nem lehet kihozni.',
  },
  rounds: ['Jöhet a második.', 'Itt a harmadik. Egészség.', 'Még egy sör. Egészség.', 'Megjött a következő. Egészség.'],
  begging: ['Rágyújtanék.', 'Jó lenne már egy cigi.', 'Sodorjunk egyet.'],
  comments: PETER_UR_COMMENTS,
}

/** Everyone the player can choose to be, in the order they are offered. */
export const CHARACTERS: Record<string, Character> = Object.fromEntries([KAREZS, KISRACZ, PETER_UR].map((character) => [character.id, character]))
