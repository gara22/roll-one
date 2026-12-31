import type { Character } from '../character'
import { type Cigarette, FILTER_END, measure, type Measurements } from '../cigarette'
import { slur } from '../slur'
import { remarkableItems, type Supplies } from '../supplies'
import { TERRIBLE, type Title, TITLES } from './comments'

/** The judgement on a finished cigarette, ready to be shown anywhere. */
export interface Verdict {
  title: string
  /** Whether it is one of the worst titles. */
  terrible: boolean
  /** Whether there is hardly anything wrong with it. */
  good: boolean
  comment: string
  /** The name of the Character who said it. */
  character: string
}

type Flaw =
  | 'ripped'
  | 'noFilter'
  | 'misplacedFilter'
  | 'crookedFilter'
  | 'tooLittle'
  | 'tooMuch'
  | 'lumpy'
  | 'loose'
  | 'tight'
  | 'cone'
  | 'flung'
  | 'dry'
  | 'soggy'

/**
 * How bad a measurement is. `extreme` is about the worst a player can make of it, so that flaws of
 * different kinds can be compared. It lies below the other two when less is worse.
 */
interface Scale {
  value: (of: Measurements) => number
  /** Up to here nothing is wrong at all. */
  flawless: number
  /** Up to here it is only a small flaw. */
  acceptable: number
  extreme: number
}

/** Below this many strands per slice there is too little tobacco. */
const TOO_LITTLE = 1

const SCALES: Record<Flaw, Scale> = {
  // Any rip is a hole. One small one is about a quarter of the way to four big ones.
  ripped: { value: (of) => of.ripped, flawless: 0, acceptable: 0, extreme: 1.6 },
  // There is no such thing as a filter that is missing a little, so this one is always equally bad.
  noFilter: { value: (of) => (of.hasFilter ? 0 : 0.5), flawless: 0, acceptable: 0, extreme: 1 },
  misplacedFilter: { value: (of) => (of.filterAt < FILTER_END ? 0 : of.filterAt), flawless: 0, acceptable: 0, extreme: 0.8 },
  // It only shows when the filter sticks out of the end.
  crookedFilter: { value: (of) => (of.filterAt < FILTER_END ? of.filterCrooked : 0), flawless: 0.05, acceptable: 0.1, extreme: 0.8 },
  tooLittle: { value: (of) => of.tobacco, flawless: 1.5, acceptable: TOO_LITTLE, extreme: 0.2 },
  tooMuch: { value: (of) => of.tobacco, flawless: 5, acceptable: 6.2, extreme: 9.5 },
  // A few strands can never lie evenly, so that is not held against them.
  lumpy: { value: (of) => (of.tobacco < TOO_LITTLE ? 0 : of.lumpiness), flawless: 0.45, acceptable: 0.65, extreme: 2 },
  loose: { value: (of) => of.packing, flawless: 0.45, acceptable: 0.3, extreme: 0.1 },
  tight: { value: (of) => of.packing, flawless: 3.2, acceptable: 4.5, extreme: 8 },
  cone: { value: (of) => Math.abs(of.cone), flawless: 0.08, acceptable: 0.18, extreme: 0.6 },
  flung: { value: (of) => of.flung, flawless: 1, acceptable: 4, extreme: 50 },
  dry: { value: (of) => of.dry, flawless: 0.06, acceptable: 0.2, extreme: 0.9 },
  soggy: { value: (of) => of.soggy, flawless: 0.06, acceptable: 0.14, extreme: 0.9 },
}

const COMBINATIONS: { title: Title; flaws: [Flaw, Flaw] }[] = [
  { title: 'tooMuchAndSoggy', flaws: ['tooMuch', 'soggy'] },
  { title: 'tooLittleAndLoose', flaws: ['tooLittle', 'loose'] },
  { title: 'rippedAndDry', flaws: ['ripped', 'dry'] },
  { title: 'noFilterAndFlung', flaws: ['noFilter', 'flung'] },
  { title: 'lumpyAndCone', flaws: ['lumpy', 'cone'] },
]

/** This many flaws are beyond any single title. */
const HOPELESS = 5

/** The step of drunkenness from which the comments get sloppy. The title never does. */
export const SLOPPY = 2

/** How often a remarkable item is commented on instead of the cigarette. */
const ABOUT_ITEM = 1 / 3

/** How far something went from `from` (0) towards `extreme` (1). Negative on the good side. */
const past = (value: number, from: number, extreme: number) => (value - from) / (extreme - from)

/** Picks the title: a hopeless case, then a special combination, then the most exaggerated flaw. */
export function judge(cigarette: Cigarette): Title {
  const measurements = measure(cigarette)
  const exaggeration = new Map<Flaw, number>()
  let flawless = true
  for (const [flaw, scale] of Object.entries(SCALES) as [Flaw, Scale][]) {
    const value = scale.value(measurements)
    if (past(value, scale.flawless, scale.extreme) > 0) flawless = false
    const bad = past(value, scale.acceptable, scale.extreme)
    if (bad > 0) exaggeration.set(flaw, bad)
  }
  if (exaggeration.size >= HOPELESS) return 'hopeless'

  const bad = (flaw: Flaw) => exaggeration.get(flaw) ?? 0
  const combinations = COMBINATIONS.filter(({ flaws }) => flaws.every(bad)).map(
    ({ title, flaws: [one, other] }) => [title, bad(one) + bad(other)] as const,
  )
  const candidates: (readonly [Title, number])[] = combinations.length ? combinations : [...exaggeration]
  if (!candidates.length) return flawless ? 'perfect' : 'passable'
  return candidates.reduce((worst, next) => (next[1] > worst[1] ? next : worst))[0]
}

/** Judges a cigarette. `step` is how drunk the Character is, and `random` gives numbers from 0 up to 1. */
export function giveVerdict(cigarette: Cigarette, character: Character, supplies: Supplies, step: number, random = Math.random): Verdict {
  const { name, comments } = character
  const title = judge(cigarette)
  // A filter that was never put in is nothing to talk about.
  const used = cigarette.filter ? supplies : { ...supplies, filter: null }
  const aboutItems = remarkableItems(used).flatMap((item) => (comments.items[item] ? [comments.items[item]] : []))
  const aboutItem = random() < ABOUT_ITEM ? aboutItems[Math.floor(random() * aboutItems.length)] : undefined
  const [sober, drunk] = aboutItem ?? comments.titles[title]
  return { title: TITLES[title], terrible: TERRIBLE.has(title), good: title === 'perfect' || title === 'passable', comment: slur(step < SLOPPY ? sober : drunk, step), character: name }
}
