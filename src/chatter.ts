import type { Smalltalk, Taste } from './character'
import type { Friend } from './friends'
import { between } from './maths'
import { slur } from './slur'

export type Occasion = Exclude<keyof Smalltalk, 'general' | Taste>

/** Seconds without a word from any Friend, until one says something general. */
const SILENCE = [25, 40] as const
/** Seconds that a line takes, and after which nobody reacts to something any more. */
const LINE = 4
const FORGOTTEN = 12
/** How often they react. */
const REACTS: Record<Occasion, number> = { terrible: 1, good: 0.67, jam: 0.67, toldOff: 0.67, desperate: 0.67 }

/** Decides which Friend says what and when. One at a time, and never over the player's own Character. */
export class Chatter {
  /** Who is talking now, and what they say, or null. */
  current: { friend: Friend; line: string } | null = null
  private readonly friends: Friend[]
  private last: Friend | null = null
  /** Seconds left of the line, and until the next general one. */
  private left = 0
  private untilGeneral = between(...SILENCE)
  /** What they are still going to react to, and for how long that makes sense. */
  private pending: { occasion: Occasion; left: number } | null = null
  /** Which line comes next, for each Friend and kind of line. */
  private readonly next = new Map<string, number>()

  constructor(friends: Friend[]) {
    this.friends = friends
  }

  /** Something happened that is worth a word. */
  react(occasion: Occasion) {
    if (Math.random() < REACTS[occasion]) this.pending = { occasion, left: FORGOTTEN }
  }

  /** One of them has something to say about their Shot, for this many seconds. */
  comment(friend: Friend, taste: Taste, seconds: number) {
    this.stop()
    this.say(friend, taste, seconds)
  }

  /** `free` says whether a Friend may speak now. A line stops as soon as they may not. */
  tick(dt: number, free: boolean) {
    this.untilGeneral -= dt
    if (this.pending && (this.pending.left -= dt) <= 0) this.pending = null
    this.left -= dt
    if (this.current && (this.left <= 0 || !free)) this.stop()
    else if (!this.current && free && (this.pending || this.untilGeneral <= 0)) {
      this.start(this.pending?.occasion ?? 'general')
      this.pending = null
    }
  }

  /** Nobody talks any more, for example because everybody gets up. */
  stop() {
    if (!this.current) return
    this.current.friend.talking = false
    this.current = null
    this.untilGeneral = between(...SILENCE)
  }

  private start(kind: keyof Smalltalk) {
    // Not the one who spoke last, unless there is nobody else.
    const others = this.friends.filter((friend) => friend !== this.last)
    const willing = (others.length ? others : this.friends).filter(({ character }) => character.asFriend.says[kind].length)
    const friend = willing[Math.floor(Math.random() * willing.length)]
    if (friend) this.say(friend, kind, LINE)
  }

  private say(friend: Friend, kind: keyof Smalltalk, seconds: number) {
    const { id, asFriend } = friend.character
    const lines = asFriend.says[kind]
    if (!lines.length) return
    const key = `${id} ${kind}`
    const index = this.next.get(key) ?? Math.floor(Math.random() * lines.length)
    this.next.set(key, index + 1)
    this.last = friend
    this.left = seconds
    friend.talking = true
    this.current = { friend, line: slur(lines[index % lines.length]!, friend.body.step) }
  }
}
