export type DoorwayEvent = 'bump' | 'shut' | 'open'

/** Seconds in which the door comes closer, in which the player recovers from a bump, and in which it swings open. */
const COMING = 0.32
const BUMP = 0.42
const OPENING = 0.5
/** How likely the player walks into the door frame, by step of drunkenness, and from which step a second time. */
const CLUMSY = [0.08, 0.35, 0.6, 0.85, 1]
const TWICE = 3

/**
 * The short moment between a Place and its Outside. The door covers everything for a while, which is
 * when the scene behind it changes. Knows nothing about how it is drawn.
 */
export class Doorway {
  readonly leadsOut: boolean
  /** How far the door has come, and how far it has swung open after that. Both from 0 to 1. */
  near = 0
  ajar = 0
  private bumps: number
  /** Seconds left before the player has recovered from a bump. */
  private dizzy = 0
  private skipped = false
  private readonly emit: (event: DoorwayEvent) => void

  constructor(leadsOut: boolean, step: number, emit: (event: DoorwayEvent) => void) {
    this.leadsOut = leadsOut
    this.emit = emit
    this.bumps = Math.random() < (CLUMSY[step] ?? 1) ? 1 : 0
    if (step >= TWICE && Math.random() < 0.5) this.bumps++
  }

  /** Whether the door hides everything, so that nothing behind it needs to be drawn. */
  get covers() {
    return this.near === 1 && this.ajar === 0
  }

  get isThrough() {
    return this.ajar === 1
  }

  /** Straight to the other side. */
  skip() {
    this.skipped = true
  }

  /** `ready` says whether the scene on the other side can be shown yet. */
  tick(dt: number, ready: boolean) {
    if (this.near < 1) {
      this.near = this.skipped ? 1 : Math.min(1, this.near + dt / COMING)
      if (this.near === 1) this.emit('shut')
      return
    }
    if (this.skipped) {
      this.ajar = 1
      return
    }
    if (this.ajar === 0) {
      this.dizzy = Math.max(0, this.dizzy - dt)
      if (this.dizzy > 0) return
      if (this.bumps > 0) {
        this.bumps--
        this.dizzy = BUMP
        return this.emit('bump')
      }
      if (!ready) return
      this.emit('open')
    }
    this.ajar = Math.min(1, this.ajar + dt / OPENING)
  }
}
