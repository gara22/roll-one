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
  outside: Outside | null
  beer: Point
  ashtray: Ashtray
  /** Fills the screen until the pictures are ready. */
  colour: string
  /** Who brings the next beer when the player asks for "Még egyet!". */
  server: Server
  /** What the Character sees that is not there. */
  mirages: Mirage[]
}

export interface Server {
  /** Where the arm comes out, in the units of the pictures, or null for the right edge of the screen. */
  from: Point | null
  sleeve: string
  skin: string
}

/** A small picture that covers part of a larger one. Its file is in the folder `mirages`. */
export interface Mirage extends Point {
  /** Name of the file. `x` and `y` say where the middle of its foot stands, in the units of the pictures. */
  picture: string
  layer: 'far' | 'middle'
  /** From the third beer, or once the Craving is full. */
  when: 'drunk' | 'craving'
  /** How far it rocks on its foot, in degrees. */
  rocks?: number
}

/** Its pictures go in a folder `outside` within the folder of the Place. */
export interface Outside {
  /** What the beer comes along in, or null when it has to stay inside. */
  beer: 'glass' | 'plastic cup' | null
}

export interface Ashtray extends Point {
  rim: string
  bowl: string
}

/** The addresses of the picture files that lie behind each other. */
export interface Pictures {
  far: string
  middle: string
  /** The table, drawn as seen from the player's seat. */
  near: string
}

export interface Place extends PlaceSettings {
  pictures: Pictures
  /** The addresses of the pictures of `mirages`, by their name. */
  miragePictures: Record<string, string>
}
