import type { Character } from './character'
import { TEXTS } from './texts'

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The words and buttons on top of the picture. */
export class Overlay {
  private readonly speaker = find('speaker')
  private readonly speech = find('speech')
  private readonly word = find('word')
  private readonly start = find<HTMLButtonElement>('start')
  private readonly again = find<HTMLButtonElement>('again')

  constructor(character: Character, onStart: () => void, onAgain: () => void) {
    this.speaker.textContent = character.name
    this.start.textContent = TEXTS.startRolling
    this.again.textContent = TEXTS.rollAnother
    this.start.addEventListener('click', onStart)
    this.again.addEventListener('click', onAgain)
  }

  say(text: string) {
    if (this.speech.textContent !== text) this.speech.textContent = text
  }

  /** Shows a big word, or hides it when null. */
  shout(word: string | null) {
    if (word && this.word.textContent !== word) this.word.textContent = word
    this.word.classList.toggle('shown', word !== null)
  }

  /** `nudge` makes the start button bounce for a player who waits. */
  buttons(start: boolean, nudge: boolean, again: boolean) {
    this.start.hidden = !start
    this.start.classList.toggle('nudge', nudge)
    this.again.hidden = !again
  }
}
