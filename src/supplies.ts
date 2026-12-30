import karezsBlue from './stickers/karezs-blue.webp'
import karezsPls from './stickers/karezs-pls.webp'

/** The items worth a comment of their own in a Verdict. The comments are in `verdict/comments.ts`. */
export type RemarkableItem =
  // Karezs: the sheet from the prescription pad. Kisrácz: the bicycle light. Péter Úr: the stickers of Karezs.
  | 'prescription'
  | 'bicycleLight'
  | 'karezsSticker'

/** Something the player can choose from a Bag. Apart from a tekerő they differ in looks only, never in handling. */
export interface Item {
  /** What the browser remembers. Different from the others in the same slot. */
  id: string
  name: string
  /** What the Character says when it is picked. */
  about: string
  /** Set when the Character may comment on it in a Verdict. */
  remarkable?: RemarkableItem
}

/** Words on paper. */
export interface Print {
  colour: string
  /** Rows on the flat sheet, at most 27 letters each. */
  sheet: string[]
  /** Rows that run along the rolled cigarette, spread around it. At most 32 letters each. */
  rolled: string[]
}

/** A picture that covers a whole paper, such as a sticker. */
export interface Picture {
  file: string
  /** The part of it that is on the sheet, from 0 to 1 of its width and height. The Bag shows all of it. */
  part: { left: number; top: number; width: number; height: number }
  /** How far down the sheet the middle of what faces the player on the finished cigarette is, from 0 to 1. */
  front: number
}

export interface Paper extends Item {
  /** How it lies on the table, and in the Bag unless it has a `picture`. */
  art: 'packet' | 'pad'
  /** What it is pulled out of. For a pad, that is its binding, without a name.
   * With a `front`, that picture takes the place of the name. */
  packet: { colour: string; side: string; name: string | null; small?: string; ink: string; front?: 'primus' }
  /** Colours of the flat sheet and its glue, and of the rolled paper with its shading and its seam. */
  sheet: string
  glue: string
  rolled: string
  shade: string
  seam: string
  print: Print
  /** Colour of a doctor's handwriting, on a form with `Rp.` and a few lines in the colour of the print. */
  scribble?: string
  /** Covers the sheet, under any print. */
  picture?: Picture
}

export interface Filter extends Item {
  art: 'slim' | 'light'
  body: string
  /** Colour of the stripe or the lens. */
  detail: string
  /** What slim ones come in. */
  box?: { colour: string; band: string; ink: string; label: string }
}

export interface Tobacco extends Item {
  /** The pouch it comes in. */
  pack: { colour: string; flap: string; ink: string; label: string; emblem?: 'camel' }
  /** The strands are a mix of these colours. */
  strands: string[]
  /** Colour in deep holes. */
  dark: string
  /** How long the strands look: 1 is usual. */
  length: number
}

/** A rolling machine. The only item that changes how a cigarette is rolled, and not just its looks. */
export interface Tekero extends Item {
  /** What the owner says when it is left out, while teaching its moves, and when it has jammed. */
  byHand: string
  lines: Record<'filter' | 'tobacco' | 'roll' | 'lick' | 'jam', string>
}

export interface Lighter {
  name: string
  /** The Zippo is a counterfeit: crooked, with the gold coming off. */
  art: 'fake zippo' | 'bic'
  colour: string
  /** Engraved into the Zippo. */
  writing?: string
  /** Has a picture of a cat on it. */
  cat?: boolean
  /** How full it is, from 0 to 1, where that can be seen. */
  gas?: number
}

/**
 * Everything a Character has with them, in the order it is offered. The first of each is chosen until
 * the player picks something else. A slot has room for 10. The lighters always come along.
 */
export interface Bag {
  papers: Paper[]
  filters: Filter[]
  tobaccos: Tobacco[]
  lighters: Lighter[]
  /** Not everybody has one. */
  tekero?: Tekero
}

/** What one cigarette is rolled from. The filter and the tekerő can be left out. */
export interface Supplies {
  paper: Paper
  filter: Filter | null
  tobacco: Tobacco
  /** What it is rolled with, or null for by hand. */
  tekero: Tekero | null
}

const OCB_PRINT: Print = {
  colour: '#9fb1c6',
  sheet: ['OCB    OCB    OCB', 'OCB    OCB', 'OCB    OCB    OCB', 'OCB    OCB'],
  rolled: ['OCB     OCB     OCB     OCB', '    OCB     OCB     OCB     OCB', 'OCB     OCB     OCB     OCB'],
}

const MASCOTTE_BOX = { colour: '#2e6d58', band: '#e0a53a', ink: '#fffdf4', label: 'MASCOTTE' }

const PRIMUS: Omit<Paper, 'about'> = {
  id: 'primus',
  name: 'Primus',
  art: 'packet',
  packet: { colour: '#f3ecdf', side: '#cdbf9f', name: 'PRIMUS', small: 'CIGARETTAPAPÍR', ink: '#8c1f26', front: 'primus' },
  sheet: '#f8f3e6',
  glue: '#e3c993',
  rolled: '#fbf7ec',
  shade: '#cbc0aa',
  seam: '#b5a78c',
  print: {
    colour: '#c79a90',
    sheet: ['PRIMUS     PRIMUS', 'PRIMUS', 'PRIMUS     PRIMUS', 'PRIMUS'],
    rolled: ['PRIMUS     PRIMUS     PRIMUS', '     PRIMUS     PRIMUS', 'PRIMUS     PRIMUS     PRIMUS'],
  },
}

const MASCOTTE: Omit<Filter, 'about'> = {
  id: 'mascotte',
  name: 'Mascotte slim',
  art: 'slim',
  body: '#fffdf4',
  detail: '#e0a53a',
  box: MASCOTTE_BOX,
}

const BLUE_CAMEL: Omit<Tobacco, 'about'> = {
  id: 'blue-camel',
  name: 'Kék Camel',
  pack: { colour: '#2f74bd', flap: '#1f5390', ink: '#f6e2a4', label: 'CAMEL', emblem: 'camel' },
  strands: ['#7a4419', '#6a3913'],
  dark: '#4f2a0e',
  length: 1,
}

export const KAREZS_BAG: Bag = {
  papers: [
    {
      id: 'ocb',
      name: 'OCB',
      about: 'Még kettő van benne. Az egyik a tiéd.',
      art: 'packet',
      packet: { colour: '#23211f', side: '#0f0e0d', name: 'OCB', ink: '#f3e3b0' },
      sheet: '#fbfaf4',
      glue: '#ecd09a',
      rolled: '#fffefa',
      shade: '#c9c3b8',
      seam: '#b3a894',
      print: OCB_PRINT,
    },
    {
      id: 'prescription',
      name: 'Recepttömb',
      about: 'Ha elfogy az OCB, ez is csak papír.',
      remarkable: 'prescription',
      art: 'pad',
      // The binding along its far edge.
      packet: { colour: '#3f8f86', side: '#b9cfc8', name: null, ink: '#f4fbf6' },
      sheet: '#e6f3ec',
      glue: '#d6c795',
      rolled: '#ebf6f0',
      shade: '#b3c9bf',
      seam: '#93aba1',
      print: { colour: '#5f9a8c', sheet: [], rolled: [] },
      scribble: '#27459c',
    },
  ],
  filters: [
    { ...MASCOTTE, about: 'Félig üres a doboz. De a másik fele tele van.' },
    {
      id: 'ocb-slim',
      name: 'OCB slim',
      about: 'Ez a tartalék. Nemsokára ennek is kell egy.',
      art: 'slim',
      body: '#dcc096',
      detail: '#23211f',
      box: { colour: '#23211f', band: '#b98d4f', ink: '#f3e3b0', label: 'OCB' },
    },
  ],
  tobaccos: [
    {
      id: 'marlboro',
      name: 'Marlboro',
      about: 'Csak ez van. De ebből is alig.',
      pack: { colour: '#f8f3ea', flap: '#cf2a2a', ink: '#23201f', label: 'MARLBORO' },
      strands: ['#a4622a', '#8a4d1e', '#bd7c3c'],
      dark: '#55300f',
      length: 1,
    },
  ],
  lighters: [
    { name: 'Zipppo', art: 'fake zippo', colour: '#dcb64e', writing: 'ZIPPPO' },
    { name: 'cicás', art: 'bic', colour: '#5cc0d6', cat: true },
  ],
  tekero: {
    id: 'ocb',
    name: 'tekerő',
    about: 'Egy haveré volt. Most is az övé, csak nálam van.',
    byHand: 'Kézzel. Az ujjaim legalább a sajátjaim.',
    lines: {
      filter: 'Dobd be a filtert. A tekerő majd helyre teszi.',
      tobacco: 'Szórd a hengerek közé. A tiédből nyugodtan többet.',
      roll: 'Húzd lefelé a hengert, párszor. Ez dolgozik helyettünk.',
      lick: 'Nyald végig. Ezt még nem tudja helyetted.',
      jam: 'Megette. Visszaadni már nem tudom.',
    },
  },
}

export const KISRACZ_BAG: Bag = {
  papers: [
    { ...PRIMUS, about: 'Primus. Egyfajta van, ne keresgélj.' },
  ],
  filters: [
    { ...MASCOTTE, about: 'Filter. Fehér. Ennyit tudok róla.' },
    {
      id: 'bicycle-light',
      name: 'Bicikli lámpa',
      about: 'Hogy hátulról is látsszon, milyen rossz ötlet.',
      remarkable: 'bicycleLight',
      art: 'light',
      body: '#3a3436',
      detail: '#e3202a',
    },
  ],
  tobaccos: [
    { ...BLUE_CAMEL, about: 'Kék. A teve ettől se vidámabb.' },
    {
      id: 'golden-virginia',
      name: 'Golden Virginia',
      about: 'Golden. Aranyat ne keress benne.',
      pack: { colour: '#22633f', flap: '#17482d', ink: '#f0c96a', label: 'GOLDEN VIRGINIA' },
      strands: ['#b9761f', '#cf9034', '#a5651a'],
      dark: '#6a3b0d',
      length: 1,
    },
  ],
  lighters: [{ name: 'ez volt a legolcsóbb', art: 'bic', colour: 'rgba(255, 158, 84, 0.62)', gas: 0.12 }],
}

/** What the stickers of Karezs have in common. They are real, and come off a stack like the sheets of a pad. */
const KAREZS_STICKER = {
  remarkable: 'karezsSticker',
  art: 'pad',
  packet: { colour: '#f4efe2', side: '#d8d0bd', name: null, ink: '#2b0f0a' },
  glue: '#e8dcc0',
  print: { colour: '#ffffff', sheet: [], rolled: [] },
} satisfies Partial<Paper>

export const PETER_UR_BAG: Bag = {
  papers: [
    { ...PRIMUS, about: 'Primus papír. Ez a szokásos.' },
    {
      ...KAREZS_STICKER,
      id: 'karezs-blue',
      name: 'Karezs matrica, kék',
      about: 'Karezs matrica. A kék.',
      sheet: '#4a72ae',
      rolled: '#4a72ae',
      shade: '#1d2f57',
      seam: '#22376a',
      picture: { file: karezsBlue, part: { left: 0, top: 0.02, width: 1, height: 0.462 }, front: 0.5 },
    },
    {
      ...KAREZS_STICKER,
      id: 'karezs-pls',
      name: 'Karezs matrica, PLS',
      about: 'Karezs matrica. Ezen szöveg is van.',
      sheet: '#2b2c40',
      rolled: '#2b2c40',
      shade: '#0c0c16',
      seam: '#6a6d8c',
      picture: { file: karezsPls, part: { left: 0, top: 0, width: 1, height: 1 }, front: 0.33 },
    },
  ],
  filters: [{ ...MASCOTTE, about: 'Mascotte filter. Slim.' }],
  tobaccos: [{ ...BLUE_CAMEL, about: 'Kék Camel. Ezt szoktam.' }],
  lighters: [{ name: 'sima', art: 'bic', colour: '#c3e03a' }],
}

export const remarkableItems = ({ paper, filter, tobacco }: Supplies): RemarkableItem[] =>
  [paper, filter, tobacco].flatMap((item) => item?.remarkable ?? [])
