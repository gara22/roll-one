import type { Point } from '../maths'

/** The settings of a Place, in the `place.ts` of its folder. Positions are in table units. */
export interface PlaceSettings {
  name: string
  /** One line for whoever is choosing, such as whether you can smoke there. */
  about: string
  /** Its position among the choices, lowest first. */
  order: number
  permitsSmoking: boolean
  /** Where the player goes to smoke, or null when they need not go anywhere. */
  outside: OutsideSettings | null
  /** The `id` of the Character it belongs to, who is always there. Most Places have none. */
  host?: string
  beer: Point
  ashtray: Ashtray
  /** Fills the screen until the pictures are ready. */
  colour: string
  /** Who brings the next beer when the player asks for "Még egyet!". */
  server: Server
  /** What is poured there as a Shot. */
  shot: ShotLook
  /** Who brings Rounds there without being asked. The player cannot order any then. */
  pourer?: PourerSettings
  /** What the Character sees that is not there. */
  mirages: Mirage[]
}

/** A Pourer. Their pictures are in the folder `pourer` of the Place, one for each `Mood`. */
export interface PourerSettings {
  name: string
  /** What they say with an offer, for each step from polite to no way out, in turns. */
  offers: string[][]
  accepted: string[]
  refused: string[]
  /** A Character who is embarrassed by them: what that one says to an offer as the player, and to a no as a Friend. */
  embarrasses?: { id: string; asPlayer: string; asFriend: string }
}

export interface ShotLook {
  colour: string
  /** The plain glass, or the souvenir with the coat of arms. */
  glass?: 'plain' | 'crest'
}

export interface Server {
  /** Where the arm comes out, in the units of the pictures, or null for the right edge of the screen. */
  from: Point | null
  sleeve: string
  skin: string
}

/** The three pictures lie behind each other. The near one is the table, or whatever stands in front of you Outside. */
export type Layer = 'far' | 'middle' | 'near'

/**
 * A small picture that stands in front of a layer. `x` and `y` say where the middle of its foot is, in
 * the units of the pictures.
 */
export interface Sight extends Point {
  /** Name of the file. */
  picture: string
  layer: Layer
}

/** A small picture that covers part of a larger one. Its file is in the folder `mirages`. */
export interface Mirage extends Sight {
  /** From the third beer, or once the Craving is full. */
  when: 'drunk' | 'craving'
  /** How far it rocks on its foot, in degrees. */
  rocks?: number
  /** How high it hops while it rocks, in units. */
  hops?: number
}

/** Everything about an Outside. Its pictures go in a folder `outside` within the folder of the Place. */
export interface OutsideSettings {
  /** What the beer comes along in, or null when it has to stay inside. Whoever reaches for it then only hears that. */
  beer: Vessel | null
  /** Where it stands there, in table units. Not used when it stays inside. */
  beerAt: Point
  colour: string
  mirages: Mirage[]
  /** What is said to whoever lights up inside, in turns. The first is the usual one. */
  warning: Lines
  /** Somebody else who smokes there, or null. */
  company: Company | null
  /** What drives past now and then, in turns. */
  traffic: Vehicle[]
  /** What may have changed at the table when the player comes back, in turns. */
  surprises: Surprise[]
}

export type Vessel = 'glass' | 'plastic cup'

/** Somebody other than the Character, and what they say. */
export interface Lines {
  name: string
  lines: string[]
}

/** Their pictures are in the folder `outside/figures`. */
export interface Company extends Sight, Lines {
  /** The picture while they inhale. */
  inhaling: string
  /** How far above their foot their mouth is. */
  tall: number
}

/** Its picture is in the folder `outside/figures`. `y` says where its wheels are. */
export interface Vehicle extends Omit<Sight, 'x'> {
  /** The way it drives, which the picture has to face. */
  towards: 'left' | 'right'
  /** In units per second. */
  speed: number
}

/** Something on the table, or somebody at it. Its picture is in the folder `surprises` of the Place. */
export interface Surprise extends Point {
  picture: string
  /** For somebody in the player's seat, who gets up and goes. */
  leaves?: boolean
  /** Who says what about it. */
  says: { name: string; line: string }
}

export interface Ashtray extends Point {
  rim: string
  bowl: string
}

/** The addresses of picture files, by their names. */
export type Files = Record<string, string>

/** Everything to be seen in one spot: a Place, or its Outside. */
export interface Scenery {
  colour: string
  pictures: Record<Layer, string>
  mirages: Mirage[]
  miragePictures: Files
  /** What comes and goes. */
  figurePictures: Files
}

export interface Outside extends OutsideSettings, Scenery {}

export interface Place extends Omit<PlaceSettings, 'outside'>, Scenery {
  outside: Outside | null
  /** The pictures of its Pourer, by mood. */
  pourerPictures: Files
}
