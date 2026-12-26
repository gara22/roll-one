import type { Rolling, Step } from './rolling'

/** The five moves the player learns, in order. */
export type Lesson = 'paper' | 'filter' | 'tobacco' | 'roll' | 'lick'

/** Finger travel, in table units, after which a player has clearly got the move. */
const LEARNED = 360
/** Finger travel in one step without getting anywhere. */
const FUMBLING = 2600
const PAUSE = 0.5
/** Seconds of doing nothing that count as being stuck. */
const STUCK = 7

export function currentLesson(rolling: Rolling): Lesson | null {
  switch (rolling.step) {
    case 'fill':
      return !rolling.hasFilter || rolling.filterIsIn || rolling.strands.length > 3 || rolling.grip === 'sprinkle' ? 'tobacco' : 'filter'
    case 'done':
      return null
    default:
      return rolling.step
  }
}

/** Decides when the see-through hand shows the move: for the first cigarette, or when stuck. */
export class Teacher {
  /** Seconds since the player last did something, or since the lesson began. */
  idle = 0
  private readonly first: boolean
  private lesson: Lesson | null = null
  private step: Step | null = null
  private travel = 0
  private travelInStep = 0

  constructor(first: boolean) {
    this.first = first
  }

  update(rolling: Rolling, travelled: number, dt: number) {
    const lesson = currentLesson(rolling)
    if (lesson !== this.lesson) {
      this.lesson = lesson
      this.travel = 0
      this.idle = 0
    }
    if (rolling.step !== this.step) {
      this.step = rolling.step
      this.travelInStep = 0
    }
    if (rolling.grip) {
      this.travel += travelled
      this.travelInStep += travelled
      this.idle = 0
    } else this.idle += dt
  }

  /** The move to show right now, or null. */
  showing(rolling: Rolling): Lesson | null {
    if (rolling.grip || rolling.seal || this.idle < PAUSE) return null
    // With enough tobacco in, the next move is the button, which draws attention to itself.
    if (rolling.canRoll) return null
    const learning = this.first && this.travel < LEARNED
    const fumbling = rolling.step !== 'fill' && this.travelInStep > FUMBLING
    return learning || fumbling || this.idle > STUCK ? this.lesson : null
  }
}
