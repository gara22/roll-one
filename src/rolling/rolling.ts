import { type Cigarette, type Rip, SLICES } from '../cigarette'
import { between, clamp, ease, type Point } from '../maths'
import {
  ENOUGH_STRANDS,
  FILTER_HOME_X,
  FILTER_START,
  isOnPaper,
  PAPER,
  PULL_LENGTH,
  ROLL_TRAVEL,
  SHEET_START,
} from './layout'

/** `fill` covers both the filter, if there is one, and the tobacco. They can be added in any order. */
export type Step = 'paper' | 'fill' | 'roll' | 'lick' | 'done'

export type RollingEvent =
  | 'rip'
  | 'paperOut'
  | 'filterUp'
  | 'filterNear'
  | 'filterDown'
  | 'rolled'
  | 'sealing'
  | 'finished'
  /** Only a tekerő does this. */
  | 'jam'

export interface Strand extends Point {
  angle: number
  length: number
  /** Height above the table while falling. */
  height: number
  fallSpeed: number
}

interface FlyingStrand extends Point {
  vx: number
  vy: number
  angle: number
  life: number
}

type Grip = 'paper' | 'filter' | 'sprinkle' | 'roll' | 'lick'

// Finger speeds in table units per second. The table is seen at a slant, so moves up and down the
// screen cover more table than moves across it.
const RIP_SPEED = 2400
const HARD_RIP_SPEED = 4200
const FLING_SPEED = 2100
const FLICK_SPEED = 900

/** How much a unit of rolling to and fro packs, so that rolling up the whole sheet packs the same whatever its size. */
const PACKING = 139 / ROLL_TRAVEL
/** How far to each side the tongue wets the glue, in slices. */
const TONGUE = (20 / PAPER.width) * SLICES
/** How wet licking along it makes the glue, however fast and however often. Only staying in one place soaks it. */
const WELL_LICKED = 1.2
/** Part of the glue that has to be licked before it can be shut. */
const LICKED = 0.6
/** How much a unit of rolling to and fro evens out the tobacco. */
const EVENING = 0.006
/** How close to its place the filter snaps to it. */
const SNAP = 34

const MAX_STRANDS = 420
const MAX_RIPS = 4

/**
 * Rolling one cigarette, from pulling the paper to licking it shut. Takes finger positions in table
 * units and knows nothing about the screen.
 */
export class Rolling {
  /** Without a filter, all of `fill` is about the tobacco. */
  readonly hasFilter: boolean
  step: Step = 'paper'
  /** What the finger is doing now, or null when it does nothing. */
  grip: Grip | null = null
  finger: Point = { x: 200, y: 400 }
  /** How far above the finger held things are shown, so a thumb does not cover them. */
  lift = 0

  pull = 0
  rips: Rip[] = []
  /** How far the sheet still has to slide to its place after coming out of the packet. */
  sheetOffset = 0

  filter = { ...FILTER_START, angle: 0.15, near: false, bounce: 0 }
  strands: Strand[] = []
  flying: FlyingStrand[] = []

  /** Tobacco per slice, counted when rolling begins. */
  tobacco: number[] = Array<number>(SLICES).fill(0)
  packing: number[] = Array<number>(SLICES).fill(0)
  wetness: number[] = Array<number>(SLICES).fill(0)
  /** How far each end is rolled up, from 0 to 1. */
  rolledLeft = 0
  rolledRight = 0
  /** How far the filter has gone into the end of the roll, from 0 to 1. It stays there when the player rolls back. */
  filterTaken = 0
  /** Brief flattening under the finger. */
  squash = 0
  /** 0 before the seam closes, then runs to 1. */
  seal = 0

  /** Set once the cigarette is finished. */
  cigarette: Cigarette | null = null

  protected readonly emit: (event: RollingEvent) => void
  private velocity: Point = { x: 0, y: 0 }
  private targetLeft = 0
  private targetRight = 0
  private flung = 0
  private sinceRip = 1
  private strandsDue = 0
  /** Spit is not spread evenly either. */
  private readonly spit = Array.from({ length: SLICES }, (_, i) => 1 + 0.2 * Math.sin(i * 1.3) + 0.3 * Math.sin(i * 0.55 + 2))

  constructor(hasFilter: boolean, emit: (event: RollingEvent) => void) {
    this.hasFilter = hasFilter
    this.emit = emit
  }

  get filterIsIn() {
    return this.hasFilter && isOnPaper(this.filter)
  }

  /** Whether there is enough tobacco to go on to rolling. */
  get canRoll() {
    return this.step === 'fill' && this.strands.length >= ENOUGH_STRANDS
  }

  /** Where the middle of the roll lies at a slice. */
  rollY(slice: number) {
    const u = (slice + 0.5) / SLICES
    return PAPER.y + PAPER.depth - (this.rolledLeft * (1 - u) + this.rolledRight * u) * ROLL_TRAVEL
  }

  startRolling() {
    if (!this.canRoll) return
    const counts = Array<number>(SLICES).fill(0)
    for (const strand of this.strands) {
      if (!isOnPaper(strand)) continue
      const slice = clamp(Math.floor(((strand.x - PAPER.x) / PAPER.width) * SLICES), 0, SLICES - 1)
      counts[slice]!++
    }
    // Each strand is longer than a slice is wide, so spread the count over its neighbours.
    this.tobacco = counts.map((_, i) => {
      let total = 0
      let weights = 0
      for (let d = -2; d <= 2; d++) {
        const count = counts[i + d]
        if (count === undefined) continue
        total += count * (3 - Math.abs(d))
        weights += 3 - Math.abs(d)
      }
      return total / weights
    })
    this.goTo('roll')
  }

  press(at: Point) {
    this.finger = { ...at }
    this.velocity = { x: 0, y: 0 }
    if (this.step === 'paper') this.grip = 'paper'
    if (this.step === 'fill') {
      const reach = this.filterIsIn ? 18 : 44
      const touchesFilter = this.hasFilter && Math.hypot(at.x - this.filter.x, at.y - this.filter.y) < reach
      this.grip = touchesFilter ? 'filter' : 'sprinkle'
      if (this.grip === 'filter') this.emit('filterUp')
    }
    if (this.step === 'roll') this.grip = 'roll'
    if (this.step === 'lick' && !this.seal) this.grip = 'lick'
  }

  release() {
    const grip = this.grip
    this.grip = null
    if (grip === 'filter') this.dropFilter()
    if (grip === 'lick' && this.isLicked) {
      this.seal = 0.001
      this.emit('sealing')
    }
  }

  /** Whether enough of the glue is wet to shut it. */
  protected get isLicked() {
    return this.wetness.filter((wet) => wet > 0.02).length > SLICES * LICKED
  }

  /** Moves the finger. `elapsed` is the real time since the last move; `dt` is the same, but capped. */
  drag(to: Point, dt: number, elapsed: number) {
    const dx = to.x - this.finger.x
    const dy = to.y - this.finger.y
    this.finger = { ...to }
    const follow = ease(80, elapsed)
    this.velocity.x += (dx / elapsed - this.velocity.x) * follow
    this.velocity.y += (dy / elapsed - this.velocity.y) * follow
    if (this.grip === 'paper') this.pullPaper(dy)
    else if (this.grip === 'filter') this.moveFilter(dt)
    else if (this.grip === 'sprinkle') this.sprinkle(dx, dy, dt)
    else if (this.grip === 'roll') this.pushRoll(dy, dt)
    else if (this.grip === 'lick') this.lick(dx, dt)
  }

  /** Everything that goes on by itself: falling, settling, unrolling and sealing. */
  tick(dt: number) {
    this.sinceRip += dt
    this.sheetOffset *= Math.exp(-dt * 9)
    this.squash *= Math.exp(-dt * 8)
    this.filter.bounce = this.filter.bounce > 0.02 ? this.filter.bounce * Math.exp(-dt * 9) : 0
    if (this.step === 'paper' && !this.grip) this.pull *= Math.exp(-dt * 5)

    for (const strand of this.strands) {
      if (!strand.height) continue
      strand.fallSpeed += dt * 900
      strand.height = Math.max(0, strand.height - strand.fallSpeed * dt)
    }
    for (const strand of this.flying) {
      strand.life -= dt
      strand.x += strand.vx * dt
      strand.y += strand.vy * dt
      strand.vy += 1260 * dt
      strand.angle += 12 * dt
    }
    this.flying = this.flying.filter((strand) => strand.life > 0)

    if (this.step === 'roll') this.tickRoll(dt)
    if (this.seal) {
      this.seal += dt * 3
      if (this.seal >= 1.25) this.finish()
    }
  }

  protected goTo(step: Step) {
    this.step = step
    this.grip = null
  }

  private pullPaper(dy: number) {
    this.pull = Math.max(0, this.pull + dy)
    const speed = this.velocity.y
    if (speed > RIP_SPEED && this.sinceRip > 0.05) {
      this.rip(speed)
      if (speed > HARD_RIP_SPEED) this.rip(speed * 0.7)
    }
    if (this.pull < PULL_LENGTH) return
    this.sheetOffset = SHEET_START + this.pull - PAPER.y
    this.emit('paperOut')
    this.goTo('fill')
  }

  private rip(speed: number) {
    if (this.rips.length >= MAX_RIPS) return
    this.sinceRip = 0
    const at = (this.finger.x - PAPER.x) / PAPER.width + between(-0.2, 0.2)
    this.rips.push({ at: clamp(at, 0.05, 0.95), depth: clamp(speed / 4800, 0.3, 0.85) })
    this.emit('rip')
  }

  protected moveFilter(dt: number) {
    const { filter, finger } = this
    const y = finger.y - this.lift
    const near = Math.abs(finger.x - FILTER_HOME_X) < SNAP && y > PAPER.y - 12 && y < PAPER.y + PAPER.depth + 12
    if (near && !filter.near) this.emit('filterNear')
    filter.near = near
    const follow = ease(28, dt)
    filter.x += ((near ? FILTER_HOME_X : finger.x) - filter.x) * follow
    filter.y += ((near ? clamp(y, PAPER.y + 18, PAPER.y + PAPER.depth - 14) : y) - filter.y) * follow
    filter.angle *= 1 - follow
  }

  /** Letting go gently leaves it straight. Letting go in full swing leaves it crooked. */
  protected dropFilter() {
    const { x, y } = this.velocity
    const speed = Math.hypot(x, y)
    const direction = Math.abs(x) > Math.abs(y) ? Math.sign(x) : -Math.sign(y)
    this.filter.angle = speed > FLICK_SPEED ? direction * clamp((speed - FLICK_SPEED) / 1500, 0.35, 0.9) : 0
    if (this.filter.near) this.filter.x = FILTER_HOME_X
    this.filter.bounce = 1
    this.emit('filterDown')
  }

  private sprinkle(dx: number, dy: number, dt: number) {
    const { x } = this.finger
    const y = this.finger.y - this.lift
    this.strandsDue += dt * 24 + Math.hypot(dx, dy) * 0.1
    for (; this.strandsDue >= 1; this.strandsDue--) {
      if (this.strands.length >= MAX_STRANDS) continue
      const back = Math.random()
      this.strands.push({
        x: x - dx * back + between(-11, 11),
        y: y - dy * back + between(-11, 11),
        angle: between(0, Math.PI),
        length: between(6, 12),
        height: between(26, 44),
        fallSpeed: 0,
      })
    }
    // The fingers also nudge what already lies there.
    if (!dx && !dy) return
    for (const strand of this.strands) {
      if (strand.height || Math.hypot(strand.x - x, strand.y - y) > 24) continue
      strand.x += dx * 0.3
      strand.y += dy * 0.3
      strand.angle += dx * 0.02
    }
  }

  protected pushRoll(dy: number, dt: number) {
    const u = clamp((this.finger.x - PAPER.x) / PAPER.width, 0, 1)
    const forward = -dy / ROLL_TRAVEL
    this.targetLeft = clamp(this.targetLeft + forward * (1.5 - u), 0, 1)
    this.targetRight = clamp(this.targetRight + forward * (0.5 + u), 0, 1)
    this.squash = Math.min(1, this.squash + Math.abs(dy) * 0.015)

    const evened = Math.min(0.4, Math.abs(dy) * PACKING * EVENING)
    this.tobacco = this.tobacco.map((own, i, all) => own + evened * (((all[i - 1] ?? own) + (all[i + 1] ?? own)) / 2 - own))

    const packed = Math.abs(dy) * PACKING * (dy > 0 ? 0.007 : 0.003)
    const tooFast = this.velocity.y < -FLING_SPEED
    for (let i = 0; i < SLICES; i++) {
      const distance = Math.abs((i + 0.5) / SLICES - u)
      this.packing[i]! += packed * Math.max(0.25, 1 - distance * 1.6)
      if (!tooFast || distance > 0.13 || this.tobacco[i]! < 0.4) continue
      const lost = this.tobacco[i]! * ease(22, dt)
      this.tobacco[i]! -= lost
      this.flung += lost
      if (Math.random() < 0.5) {
        this.flying.push({
          x: PAPER.x + i * (PAPER.width / SLICES),
          y: this.rollY(i),
          vx: between(-180, 180),
          vy: between(-700, -240),
          angle: between(0, 3),
          life: 1.6,
        })
      }
    }
  }

  protected tickRoll(dt: number) {
    if (!this.grip) {
      // Left alone, it slowly unrolls.
      this.targetLeft = Math.max(0, this.targetLeft - dt * 0.06)
      this.targetRight = Math.max(0, this.targetRight - dt * 0.06)
    }
    const follow = ease(30, dt)
    this.rolledLeft += (this.targetLeft - this.rolledLeft) * follow
    this.rolledRight += (this.targetRight - this.rolledRight) * follow
    if (this.filterIsIn) this.filterTaken = Math.max(this.filterTaken, clamp((this.filter.y + 2 - this.rollY(0)) / 25, 0, 1))
    if (Math.max(this.rolledLeft, this.rolledRight) < 0.985) return
    this.emit('rolled')
    this.goTo('lick')
  }

  private lick(dx: number, dt: number) {
    const parts = Math.max(1, Math.ceil(Math.abs(dx) / 5))
    for (let part = 0; part < parts; part++) {
      const middle = ((this.finger.x - (dx * part) / parts - PAPER.x) / PAPER.width) * SLICES
      for (let i = Math.max(0, Math.ceil(middle - TONGUE)); i <= Math.min(SLICES - 1, middle + TONGUE); i++) {
        const wet = this.wetness[i]!
        const licked = (Math.abs(dx) / parts) * 0.045 * Math.max(0, 1 - wet / WELL_LICKED)
        this.wetness[i] = wet + (licked + (dt / parts) * 1.5) * this.spit[i]!
      }
    }
  }

  protected finish() {
    this.seal = 0
    this.cigarette = {
      tobacco: [...this.tobacco],
      packing: [...this.packing],
      wetness: [...this.wetness],
      rips: this.rips.map((rip) => ({ ...rip })),
      filter: this.filterIsIn
        ? { at: (this.filter.x - PAPER.x) / PAPER.width, angle: this.filter.angle }
        : null,
      cone: this.rolledLeft - this.rolledRight,
      flung: this.flung,
    }
    this.goTo('done')
    this.emit('finished')
  }
}
