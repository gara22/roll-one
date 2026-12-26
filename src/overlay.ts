import { drawLung } from './draw/lung'
import { Ink } from './draw/ink'
import { clamp, type Point } from './maths'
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

  private readonly more = find<HTMLButtonElement>('more')
  private readonly lung = find<HTMLCanvasElement>('lung')
  private readonly lungInk = new Ink(this.lung.getContext('2d')!)

  constructor(on: { start(): void; light(): void; again(): void; leave(): void; more(): void }) {
    find('authority').textContent = TEXTS.stamp
    this.start.textContent = TEXTS.startRolling
    this.light.textContent = TEXTS.lightUp
    this.again.textContent = TEXTS.rollAnother
    this.leave.textContent = TEXTS.chooseAgain
    this.more.textContent = TEXTS.anotherBeer
    this.lung.setAttribute('aria-label', TEXTS.craving)
    this.start.addEventListener('click', on.start)
    this.light.addEventListener('click', on.light)
    this.again.addEventListener('click', on.again)
    this.leave.addEventListener('click', on.leave)
    this.more.addEventListener('click', on.more)
  }

  /** Shows the words and buttons of a Character, or hides everything when null. */
  speakAs(name: string | null) {
    find('top').hidden = find('bottom').hidden = this.lung.hidden = name === null
    if (name === null) this.more.hidden = true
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

  /** Shows how badly the Character wants a cigarette, from 0 to 1. `still` keeps the lung from trembling. */
  showCraving(craving: number, time: number, still: boolean) {
    drawLung(this.lungInk, craving, time, still)
  }

  /** Offers another beer below a spot on the screen, and also below the stamp, or takes the offer away when null. */
  offerBeer(at: Point | null) {
    this.more.hidden = at === null
    if (!at) return
    const width = this.more.offsetWidth
    const x = clamp(at.x - width / 2, 8, window.innerWidth - width - 8)
    const y = this.stamp.hidden ? at.y : Math.max(at.y, this.stamp.getBoundingClientRect().bottom + 4)
    this.more.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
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
