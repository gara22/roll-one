import { FILTER_PART, SLICES } from '../cigarette'
import { between, clamp, ease, type Point } from '../maths'
import { FILTER_HOME_X, PAPER } from './layout'
import { Rolling, type RollingEvent, type Strand } from './rolling'

/** Where the tekerő stands on the table, in table units. Its rollers are as long as the paper is wide. */
export const MACHINE = { left: 62, right: 338, top: 196, bottom: 330 }
/** The middle of the gap between the rollers, where everything goes. */
export const GAP_Y = 262
/** How far the rollers have to be turned, and the parts of that at which the paper starts to go in and is in up to its glue. */
const TURNING = 430
export const FEED = { from: 0.24, to: 1 }
/** How often it jams, and how far in. */
const JAMS = 1 / 15
const JAMS_AT = 0.68
/** Part of the glue that has to be licked. The machine presses the rest shut. */
const LICKED = 0.35
/** Strands per slice between which the machine makes the best of it, and what it can make of them. */
const FORGIVES = { from: 0.7, to: 7 }
const MAKES = { least: 1.9, most: 4.4 }

/**
 * Rolling one cigarette with a tekerő. The player still does everything, but nothing needs care: the
 * filter always lands right, the tobacco spreads by itself and the rollers do the rest. Unless it jams.
 */
export class MachineRolling extends Rolling {
  /** How far the rollers have been turned, from 0 to 1. */
  turned = 0
  /** How far they have closed around the tobacco, from 0 to 1. */
  closed = 0
  jammed = false
  private readonly jams: boolean
  /** Whether a jam also keeps the glue from holding everywhere. */
  private leaks = false

  constructor(hasFilter: boolean, emit: (event: RollingEvent) => void, jams = Math.random() < JAMS) {
    super(hasFilter, emit)
    this.jams = jams
    // The paper comes later, so there is none to pull out first.
    this.step = 'fill'
  }

  /** How far the paper has gone in, from 0 to 1. Negative before it is there. */
  get fed() {
    return (this.turned - FEED.from) / (FEED.to - FEED.from)
  }

  override get canRoll() {
    return this.step === 'fill' && this.caught.length >= 12
  }

  /** The strands that fell into the machine, not next to it. */
  get caught() {
    return this.strands.filter(isInside)
  }

  override startRolling() {
    if (!this.canRoll) return
    const amount = this.caught.length / SLICES
    const made = amount < FORGIVES.from || amount > FORGIVES.to ? amount : clamp(amount, MAKES.least, MAKES.most)
    this.tobacco = this.tobacco.map((_, i) => made * (1 + 0.06 * Math.sin(i * 0.9)))
    this.goTo('roll')
  }

  override tick(dt: number) {
    super.tick(dt)
    this.closed += ((this.step === 'fill' ? 0 : 1) - this.closed) * ease(9, dt)
    if (this.step !== 'fill') return
    // What falls in slides into the gap and spreads along it.
    const start = PAPER.x + PAPER.width * (this.hasFilter ? FILTER_PART : 0) + 6
    const slide = ease(5, dt)
    let i = 0
    for (const strand of this.strands) {
      if (strand.height || !isInside(strand)) continue
      const x = start + ((i++ * 0.618) % 1) * (PAPER.x + PAPER.width - 4 - start)
      strand.x += (x - strand.x) * slide
      strand.y += (GAP_Y + Math.sin(i * 2.3) * 9 - strand.y) * slide
    }
  }

  protected override moveFilter(dt: number) {
    const { filter, finger } = this
    const follow = ease(28, dt)
    filter.x += (finger.x - filter.x) * follow
    filter.y += (finger.y - this.lift - filter.y) * follow
    filter.angle *= 1 - follow
  }

  /** Wherever it is let go, it ends up in its place. */
  protected override dropFilter() {
    Object.assign(this.filter, { x: FILTER_HOME_X, y: GAP_Y, angle: 0, bounce: 1 })
    this.emit('filterDown')
  }

  /** Only towards the player: the rollers turn one way. */
  protected override pushRoll(dy: number) {
    if (dy <= 0) return
    this.turned = Math.min(1, this.turned + dy / TURNING)
    if (this.jams && !this.jammed && this.turned >= JAMS_AT) this.jam()
    if (this.turned < 1) return
    this.emit('rolled')
    this.goTo('lick')
  }

  protected override tickRoll() {}

  /** It chews up what is in it. The player has to let go, and can turn on afterwards. */
  private jam() {
    this.jammed = true
    this.grip = null
    this.rips = [0.24, 0.52, 0.8].map((at) => ({ at: at + between(-0.08, 0.08), depth: between(0.5, 0.85) }))
    const [phase, lean] = [between(0, 6), between(0.25, 0.5)]
    this.tobacco = this.tobacco.map((own, i) => own * Math.max(0.05, 1 + 1.3 * Math.sin(i * 0.55 + phase)))
    this.rolledLeft = lean
    this.leaks = Math.random() < 0.4
    this.emit('jam')
  }

  protected override get isLicked() {
    return this.wetness.filter((wet) => wet > 0.02).length > SLICES * LICKED
  }

  protected override finish() {
    // It squeezes everything evenly and spreads the spit.
    this.packing = this.packing.map(() => 1)
    this.wetness = this.wetness.map((_, i) => (this.leaks && i % 17 > 12 ? 0 : 1))
    super.finish()
  }
}

const isInside = ({ x, y }: Strand | Point) => x > MACHINE.left && x < MACHINE.right && y > MACHINE.top - 10 && y < MACHINE.bottom + 10
