import type { Point } from '../maths'

/** The settings of a Place, in the `place.ts` of its folder. Positions are in table units. */
export interface PlaceSettings {
  permitsSmoking: boolean
  /** Where the player goes to smoke, or null when they need not go anywhere. */
  outside: Outside | null
  beer: Point
  ashtray: Ashtray
  /** Fills the screen until the pictures are ready. */
  colour: string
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
}
