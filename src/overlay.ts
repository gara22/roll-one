import type { Character } from './character'
import { TEXTS } from './texts'

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The words and buttons on top of the picture. */
export class Overlay {
  private readonly speaker = find('speaker')
  private readonly speech = find('speech')
  private readonly word = find('word')
  private readonly bubble = find('bubble')
  private readonly start = find<HTMLButtonElement>('start')
  private readonly light = find<HTMLButtonElement>('light')
  private readonly again = find<HTMLButtonElement>('again')

  constructor(character: Character, onStart: () => void, onLight: () => void, onAgain: () => void) {
    this.speaker.textContent = character.name
    this.start.textContent = TEXTS.startRolling
    this.light.textContent = TEXTS.lightUp
    this.again.textContent = TEXTS.rollAnother
    this.start.addEventListener('click', onStart)
    this.light.addEventListener('click', onLight)
    this.again.addEventListener('click', onAgain)
  }

  /** Shows what the Character says, or no bubble at all when null. */
  say(text: string | null) {
    this.bubble.classList.toggle('silent', text === null)
    if (text !== null && this.speech.textContent !== text) this.speech.textContent = text
  }

  /** Shows a big word, or hides it when null. */
  shout(word: string | null) {
    if (word && this.word.textContent !== word) this.word.textContent = word
    this.word.classList.toggle('shown', word !== null)
  }

  /** Shows the buttons that can be used now. `nudge` makes the start button bounce for a player who waits. */
  buttons(shown: { start?: boolean; nudge?: boolean; light?: boolean; again?: boolean }) {
    this.start.hidden = !shown.start
    this.start.classList.toggle('nudge', shown.nudge ?? false)
    this.light.hidden = !shown.light
    this.again.hidden = !shown.again
    this.again.classList.toggle('second', shown.light ?? false)
  }
}
