import type { Point } from './maths'

interface PointerHandlers {
  /** Returns whether the finger has something to do. If not, another one may come instead. */
  press(at: Point, touch: boolean): boolean
  release(): void
}

/** Follows one finger or the mouse on an element. A second finger is ignored. */
export class Pointer {
  at: Point = { x: 0, y: 0 }
  private id: number | null = null

  constructor(element: HTMLElement, handlers: PointerHandlers) {
    const move = (event: PointerEvent) => {
      this.at = { x: event.clientX, y: event.clientY }
    }
    element.addEventListener('pointerdown', (event) => {
      if (this.id !== null || event.button !== 0) return
      element.setPointerCapture(event.pointerId)
      move(event)
      if (handlers.press(this.at, event.pointerType !== 'mouse')) this.id = event.pointerId
    })
    element.addEventListener('pointermove', (event) => {
      if (event.pointerId === this.id) move(event)
    })
    const end = (event: PointerEvent) => {
      if (event.pointerId !== this.id) return
      this.id = null
      if (event.type === 'pointerup') move(event)
      handlers.release()
    }
    element.addEventListener('pointerup', end)
    element.addEventListener('pointercancel', end)
    // Keeps iOS from scrolling, zooming or selecting.
    element.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false })
    element.addEventListener('contextmenu', (event) => event.preventDefault())
  }
}
