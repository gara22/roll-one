/** The cigarette is measured in this many slices along its length. */
export const SLICES = 50

/** A filter whose middle is within this part of the length sits at the mouth end, where it belongs. */
export const FILTER_END = 0.15

/** The part of the length that a filter takes up. */
export const FILTER_PART = 2 / 11

export interface Rip {
  /** Where along the length, from 0 (mouth end) to 1 (lit end). */
  at: number
  /** How deep, from 0 to 1. */
  depth: number
}

/**
 * A finished cigarette as plain data: everything Rolling did to it, and nothing about how it is
 * drawn. Lists hold one number per slice, starting at the mouth end.
 */
export interface Cigarette {
  /** Strands of tobacco in each slice. About 1 to 4 is sensible. */
  tobacco: number[]
  /** How tightly each slice is packed. 0 is loose, 1 is good, above 1.9 is a brick. */
  packing: number[]
  /** How wet the glue got. Below `DRY` it does not stick, above `SOGGY` the paper is soaked. */
  wetness: number[]
  rips: Rip[]
  /** `at` runs from 0 (mouth end) to 1 (lit end); `angle` is in radians, 0 is straight. */
  filter: { at: number; angle: number } | null
  /** From -1 to 1. Above 0 it is fat at the lit end, below 0 at the mouth end. */
  cone: number
  /** Tobacco that flew out while rolling, in strands. */
  flung: number
}

export const DRY = 0.3
export const SOGGY = 2

/** The whole cigarette summed up in single numbers, for judging it. */
export interface Measurements {
  /** How deep all the rips are together. One is from 0.3 to 0.85 deep, and there are at most 4. */
  ripped: number
  hasFilter: boolean
  /** 0 is the very mouth end, 1 the lit end. 0 without a filter. */
  filterAt: number
  /** 0 is straight, 1 is sideways. 0 without a filter. */
  filterCrooked: number
  /** Average strands per slice. */
  tobacco: number
  /** How uneven the tobacco is compared to how much there is. 0 is perfectly even. */
  lumpiness: number
  packing: number
  cone: number
  flung: number
  /** Part of the seam that is too dry to stick, from 0 to 1. */
  dry: number
  /** Part of the seam that is soaked, from 0 to 1. */
  soggy: number
}

export const average = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length

export function measure(cigarette: Cigarette): Measurements {
  const { tobacco, packing, wetness, filter } = cigarette
  // There is no room for tobacco where the filter is, so nobody is blamed for that.
  const room = filter && filter.at < FILTER_END ? tobacco.slice(Math.ceil(FILTER_PART * SLICES)) : tobacco
  const mean = average(room)
  const spread = Math.sqrt(average(room.map((value) => (value - mean) ** 2)))
  return {
    ripped: cigarette.rips.reduce((sum, rip) => sum + rip.depth, 0),
    hasFilter: filter !== null,
    filterAt: filter ? filter.at : 0,
    filterCrooked: filter ? Math.abs(Math.sin(filter.angle)) : 0,
    tobacco: mean,
    lumpiness: mean > 0 ? spread / mean : 0,
    packing: average(packing),
    cone: cigarette.cone,
    flung: cigarette.flung,
    dry: wetness.filter((wet) => wet < DRY).length / wetness.length,
    soggy: wetness.filter((wet) => wet > SOGGY).length / wetness.length,
  }
}
