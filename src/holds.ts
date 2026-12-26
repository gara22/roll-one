export type Hold = 'smoke' | 'drink'

const KEYS: Record<string, Hold | undefined> = { f: 'smoke', j: 'drink' }
const BUTTONS: Record<number, Hold | undefined> = { 0: 'smoke', 2: 'drink' }
/** The bit in `MouseEvent.buttons` that goes with each button. */
const PRESSED: Record<number, number> = { 0: 1, 2: 2 }

/**
 * The two things the player can hold down, together or apart: fingers on the left and right half of
 * the screen, the F and J keys, or the two mouse buttons. `wants` decides whether a new press counts;
 * a press that does not count stays ignored until it is let go.
 */
export class Holds {
  /** Everything that holds something down now: a finger, a key or a mouse button. */
  private readonly sources = new Map<string, Hold>()

  constructor(element: HTMLElement, wants: (hold: Hold, by: 'touch' | 'mouse' | 'key') => boolean) {
    const press = (source: string, hold: Hold, by: 'touch' | 'mouse' | 'key') => {
      if (!this.sources.has(source) && wants(hold, by)) this.sources.set(source, hold)
    }
    const release = (source: string) => this.sources.delete(source)

    element.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse') return
      press(`finger ${event.pointerId}`, event.clientX < element.clientWidth / 2 ? 'smoke' : 'drink', 'touch')
    })
    // On the window, so a finger that slides off or is taken away by the phone is never missed.
    for (const type of ['pointerup', 'pointercancel'] as const)
      window.addEventListener(type, (event) => release(`finger ${event.pointerId}`))

    // Pointer events report only the first of two mouse buttons, so the mouse needs its own.
    element.addEventListener('mousedown', (event) => {
      const hold = BUTTONS[event.button]
      if (hold) press(`button ${event.button}`, hold, 'mouse')
    })
    window.addEventListener('mouseup', (event) => release(`button ${event.button}`))
    window.addEventListener('mousemove', (event) => {
      // A button can also be let go outside the window.
      for (const button of [0, 2]) if (!(event.buttons & PRESSED[button]!)) release(`button ${button}`)
    })
    window.addEventListener('contextmenu', (event) => event.preventDefault())

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase()
      const hold = KEYS[key]
      if (hold && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) press(`key ${key}`, hold, 'key')
    })
    window.addEventListener('keyup', (event) => release(`key ${event.key.toLowerCase()}`))

    window.addEventListener('blur', () => this.releaseAll())
    window.addEventListener('pagehide', () => this.releaseAll())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll()
    })
  }

  has(hold: Hold) {
    for (const held of this.sources.values()) if (held === hold) return true
    return false
  }

  releaseAll() {
    this.sources.clear()
  }
}
