import type { Character } from './character'
import { drawLung } from './draw/lung'
import type { Head } from './draw/friends'
import { Ink } from './draw/ink'
import { clamp, type Point } from './maths'
import { type Face, RoundPortrait } from './portraits'
import { TEXTS } from './texts'

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** The part of the screen on each side that the Portrait and the lung take, and how far down they reach, in pixels. */
const CORNER = { width: 78, height: 84 }

/** Milliseconds that the no needs to jump away. */
const DODGING = 250

/** The words and buttons on top of the picture. */
export class Overlay {
  private readonly portrait = new RoundPortrait(find('portrait'))
  private readonly speaker = find('speaker')
  private readonly speech = find('speech')
  private readonly word = find('word')
  private readonly bubble = find('bubble')
  private readonly stamp = find('stamp')
  private readonly title = find('title')
  private readonly start = find<HTMLButtonElement>('start')
  private readonly light = find<HTMLButtonElement>('light')
  private readonly send = find<HTMLButtonElement>('send')
  private readonly out = find<HTMLButtonElement>('out')
  private readonly putOut = find<HTMLButtonElement>('putOut')
  private readonly back = find<HTMLButtonElement>('in')
  private readonly again = find<HTMLButtonElement>('again')
  private readonly leave = find<HTMLButtonElement>('leave')

  /** What somebody other than the Character says. */
  private readonly other = find('other')
  private readonly otherName = find('otherName')
  private readonly otherSpeech = find('otherSpeech')
  private readonly friend = find('friend')
  private readonly friendName = find('friendName')
  private readonly friendSpeech = find('friendSpeech')
  private readonly more = find<HTMLButtonElement>('more')
  private readonly shots = find<HTMLButtonElement>('shots')
  private readonly offer = find('offer')
  private readonly accept = find<HTMLButtonElement>('accept')
  private readonly refuse = find<HTMLButtonElement>('refuse')
  /** Whether the no still has to jump away once. */
  private dodges = false
  /** When it did, in milliseconds: on its way it cannot be hit. */
  private dodgedAt = -Infinity
  private readonly lung = find<HTMLCanvasElement>('lung')
  private readonly lungInk = new Ink(this.lung.getContext('2d')!)

  constructor(on: { start(): void; light(): void; send(): void; out(): void; putOut(): void; back(): void; again(): void; leave(): void; more(): void; shots(): void; accept(): void; refuse(): void }) {
    find('authority').textContent = TEXTS.stamp
    this.start.textContent = TEXTS.startRolling
    this.light.textContent = TEXTS.lightUp
    this.send.textContent = TEXTS.send
    this.out.textContent = TEXTS.goOut
    this.putOut.textContent = TEXTS.putOut
    this.back.textContent = TEXTS.goIn
    this.leave.textContent = TEXTS.chooseAgain
    this.more.textContent = TEXTS.anotherBeer
    this.shots.textContent = TEXTS.orderShots
    this.accept.textContent = TEXTS.acceptShot
    this.lung.setAttribute('aria-label', TEXTS.craving)
    this.start.addEventListener('click', on.start)
    this.light.addEventListener('click', on.light)
    this.send.addEventListener('click', on.send)
    this.out.addEventListener('click', on.out)
    this.putOut.addEventListener('click', on.putOut)
    this.back.addEventListener('click', on.back)
    this.again.addEventListener('click', on.again)
    this.leave.addEventListener('click', on.leave)
    this.more.addEventListener('click', on.more)
    this.shots.addEventListener('click', on.shots)
    this.accept.addEventListener('click', on.accept)
    this.refuse.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && this.dodge())
    // A key gets no for an answer at once: `detail` counts clicks, and is 0 without any.
    this.refuse.addEventListener('click', (event) => {
      if (!event.detail || !this.dodge()) on.refuse()
    })
  }

  /** Shows the words and buttons of a Character, or hides everything when null. */
  speakAs(character: Character | null) {
    find('top').hidden = find('bottom').hidden = this.lung.hidden = character === null
    if (!character) {
      this.more.hidden = this.other.hidden = this.friend.hidden = true
      return
    }
    this.speaker.textContent = character.name
    this.portrait.show(character.portrait, character.colours[0])
  }

  /** Changes the face on the Portrait, which stays in sight while the Character says nothing. */
  look(face: Face) {
    this.portrait.look(face)
  }

  /** Shows what the Character says, or no bubble at all when null. */
  say(text: string | null) {
    this.bubble.classList.toggle('silent', text === null)
    if (text !== null && this.speech.textContent !== text) this.speech.textContent = text
  }

  /**
   * Shows what somebody else says, or nothing when null. `at` is their mouth on the screen, or null for
   * somebody who is out of sight on the right.
   */
  sayOther(says: { name: string; line: string } | null, at: Point | null) {
    const { other } = this
    other.hidden = says === null
    if (!says) return
    if (this.otherName.textContent !== says.name) this.otherName.textContent = says.name
    if (this.otherSpeech.textContent !== says.line) this.otherSpeech.textContent = says.line
    other.classList.toggle('offscreen', at === null)
    const { offsetWidth: width, offsetHeight: height } = other
    const x = at ? Math.min(at.x + 18, window.innerWidth - width - 8) : window.innerWidth - width - 20
    let y = at ? clamp(at.y - height / 2, 8, window.innerHeight - height) : window.innerHeight * 0.36
    if (!at) {
      // Below the offer of another beer when that is in the way, and above the other buttons.
      const beer = this.more.getBoundingClientRect()
      if (!this.more.hidden && beer.right > x && beer.bottom + 8 > y && beer.top < y + height) y = beer.bottom + 8
      const stamp = this.stamp.getBoundingClientRect()
      if (!this.stamp.hidden && stamp.right > x && stamp.bottom + 4 > y && stamp.top < y + height) y = stamp.bottom + 4
      y = Math.min(y, find('bottom').getBoundingClientRect().top - height - 8)
    }
    other.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  }

  /** Shows what a Friend says, by their `head`, or nothing when null. */
  sayFriend(says: { name: string; line: string; head: Head } | null) {
    const { friend } = this
    friend.hidden = says === null
    if (!says) return
    const { name, line, head } = says
    if (this.friendName.textContent !== name) this.friendName.textContent = name
    if (this.friendSpeech.textContent !== line) this.friendSpeech.textContent = line
    const { innerWidth: screen } = window
    const { offsetWidth: width, offsetHeight: height } = friend
    const above = head.top - height - 14
    // Above the head, also between the two corners, or beside it, towards the middle, where there is no room for that.
    const isAbove = above >= CORNER.height || (screen < window.innerHeight && above >= 12)
    const isRight = head.mouth.x > screen / 2
    const margin = isAbove && above < CORNER.height ? CORNER.width : 8
    const beside = isRight ? head.mouth.x - head.half - 14 - width : head.mouth.x + head.half + 14
    const x = clamp(isAbove ? head.mouth.x - width / 2 : beside, margin, screen - width - margin)
    const y = isAbove ? above : Math.max(CORNER.height, head.mouth.y - height / 2 - 40)
    friend.dataset.tail = isAbove ? 'down' : isRight ? 'right' : 'left'
    friend.style.setProperty('--tail', `${Math.round(clamp(head.mouth.x - x - 10, 16, width - 36))}px`)
    friend.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`
  }

  /** Shows a big word, or hides it when null. */
  shout(word: string | null) {
    if (word && this.word.textContent !== word) this.word.textContent = word
    this.word.classList.toggle('shown', word !== null)
  }

  /**
   * Stamps the title of a Verdict, or takes it away when null. `hushed` hides it for a while. `top` is
   * where it goes on a phone held upright, in pixels.
   */
  stampTitle(title: string | null, hushed: boolean, top: number) {
    this.stamp.style.setProperty('--top', `${Math.round(top)}px`)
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

  /**
   * Shows the answers to a Pourer, or none when null. `shy` makes the no small, and `dodges` makes it
   * jump away once. Without `canRefuse` both answers mean yes.
   */
  offerShot(offer: { canRefuse: boolean; shy: boolean; dodges: boolean } | null) {
    const isNew = this.offer.hidden && offer !== null
    this.offer.hidden = offer === null
    if (!offer || !isNew) return
    this.refuse.textContent = !offer.canRefuse ? TEXTS.giveIn : offer.shy ? TEXTS.refuseShyly : TEXTS.refuseShot
    this.refuse.classList.toggle('shy', offer.shy)
    this.refuse.classList.remove('dodged')
    this.dodges = offer.dodges
  }

  /** The no jumps to the other side of the yes. Returns whether it got away. */
  private dodge() {
    if (!this.dodges) return performance.now() - this.dodgedAt < DODGING
    this.dodges = false
    this.dodgedAt = performance.now()
    const [yes, no] = [this.accept.offsetWidth, this.refuse.offsetWidth]
    this.refuse.style.setProperty('--dodge', `${-(yes + no + 24)}px`)
    this.refuse.classList.add('dodged')
    return true
  }

  /**
   * Shows the buttons that can be used now. Leaving goes with `again`. `isFirst` says that nothing
   * was rolled there yet, which makes Rolling the main thing to do. A nudged button bounces.
   */
  buttons(shown: { start: boolean; light: boolean; send: boolean; out: boolean; putOut: boolean; back: boolean; again: boolean; shots: boolean; isFirst: boolean; nudgeStart: boolean; nudgeOut: boolean }) {
    this.start.hidden = !shown.start
    this.start.classList.toggle('nudge', shown.nudgeStart)
    this.light.hidden = !shown.light
    this.send.hidden = !shown.send
    this.out.hidden = !shown.out
    this.out.classList.toggle('nudge', shown.nudgeOut)
    this.out.classList.toggle('second', shown.isFirst)
    this.putOut.hidden = !shown.putOut
    this.shots.hidden = !shown.shots
    this.back.hidden = !shown.back
    this.again.hidden = this.leave.hidden = !shown.again
    this.again.classList.toggle('second', !shown.isFirst && (shown.light || shown.out))
    const roll = shown.isFirst ? TEXTS.rollFirst : TEXTS.rollAnother
    if (this.again.textContent !== roll) this.again.textContent = roll
  }
}
