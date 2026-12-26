import { TEXTS } from './texts'

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The words and buttons on top of the picture. */
export class Overlay {
  private readonly speaker = find('speaker')
  private readonly speech = find('speech')
  private readonly word = find('word')
  private readonly bubble = find('bubble')
  private readonly stamp = find('stamp')
  private readonly title = find('title')
  private readonly start = find<HTMLButtonElement>('start')
  private readonly light = find<HTMLButtonElement>('light')
  private readonly again = find<HTMLButtonElement>('again')
  private readonly leave = find<HTMLButtonElement>('leave')

  constructor(on: { start(): void; light(): void; again(): void; leave(): void }) {
    find('authority').textContent = TEXTS.stamp
    this.start.textContent = TEXTS.startRolling
    this.light.textContent = TEXTS.lightUp
    this.again.textContent = TEXTS.rollAnother
    this.leave.textContent = TEXTS.chooseAgain
    this.start.addEventListener('click', on.start)
    this.light.addEventListener('click', on.light)
    this.again.addEventListener('click', on.again)
    this.leave.addEventListener('click', on.leave)
  }

  /** Shows the words and buttons of a Character, or hides everything when null. */
  speakAs(name: string | null) {
    find('top').hidden = find('bottom').hidden = name === null
    if (name !== null) this.speaker.textContent = name
  }

  /**
   * Shows what the Character says, or no bubble at all when null. A `hushed` bubble is invisible but
   * takes its room already, so that nothing below it moves when it appears.
   */
  say(text: string | null, hushed = false) {
    this.bubble.classList.toggle('silent', text === null || hushed)
    if (text !== null && this.speech.textContent !== text) this.speech.textContent = text
  }

  /** Shows a big word, or hides it when null. */
  shout(word: string | null) {
    if (word && this.word.textContent !== word) this.word.textContent = word
    this.word.classList.toggle('shown', word !== null)
  }

  /** Stamps the title of a Verdict, or takes it away when null. `hushed` hides it for a while. */
  stampTitle(title: string | null, hushed: boolean) {
    if (title !== null && this.title.textContent !== title) this.title.textContent = title
    this.stamp.hidden = title === null
    this.stamp.classList.toggle('silent', hushed)
  }

  /** Shows the buttons that can be used now. Leaving goes with `again`. `nudge` makes the start button bounce for a player who waits. */
  buttons(shown: { start?: boolean; nudge?: boolean; light?: boolean; again?: boolean }) {
    this.start.hidden = !shown.start
    this.start.classList.toggle('nudge', shown.nudge ?? false)
    this.light.hidden = !shown.light
    this.again.hidden = this.leave.hidden = !shown.again
    this.again.classList.toggle('second', shown.light ?? false)
  }
}
