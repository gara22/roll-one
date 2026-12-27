import type { Character } from './character'
import { Ink } from './draw/ink'
import { drawByHand, drawFilterItem, drawLighter, drawNoFilter, drawPaperItem, drawTekeroItem, drawTobaccoItem } from './draw/items'
import { recall, remember } from './memory'
import { type Face, RoundPortrait } from './portraits'
import type { Item, Supplies } from './supplies'
import { TEXTS } from './texts'

/** What is remembered, and picked, when the filter is left out. */
const NO_FILTER = 'none'
/** The same for the tekerő. */
const BY_HAND = 'none'
/** The screen ignores the button this many milliseconds, so a double tap does not skip it. */
const SETTLING = 300
const FADING = 250
/** Items are drawn this many times a second, which makes their outlines live. */
const REDRAWS = 6

type Slot = 'paper' | 'filter' | 'tobacco' | 'tekero'
type Draw = (ink: Ink, u: number) => void

/** One item as it is offered. */
interface Offer {
  id: string
  name: string
  about: string
  draw: Draw
}

/** The open Bag: the player picks paper, filter and tobacco before each cigarette, and whether to use a tekerő. */
export class BagScreen {
  /** Whether the player is choosing now. */
  open = false

  private readonly screen = document.getElementById('bag') as HTMLFormElement
  private readonly portrait = new RoundPortrait(document.getElementById('ownerPortrait')!)
  private readonly speaker = document.getElementById('owner')!
  private readonly speech = document.getElementById('remark')!
  private readonly slots = document.getElementById('slots')!
  private readonly lighter = document.getElementById('lighter')!
  private readonly go = document.getElementById('go') as HTMLButtonElement
  private pictures: { ink: Ink; draw: Draw }[] = []
  private drawnAt = -1
  private shownAt = 0
  private onPicked: () => void = () => {}

  /** `onTap` runs with every choice, for its sound. */
  constructor(onTap: () => void) {
    document.getElementById('contents')!.textContent = TEXTS.chooseItems
    this.go.textContent = TEXTS.useItems
    this.screen.addEventListener('change', onTap)
    this.screen.addEventListener('submit', (event) => {
      event.preventDefault()
      if (!this.open || performance.now() - this.shownAt < SETTLING) return
      onTap()
      this.leave()
      this.onPicked()
    })
  }

  /** Opens the Bag of a Character with their last choices already picked. */
  start(character: Character, onPicked: (supplies: Supplies) => void) {
    const { bag } = character
    this.open = true
    this.shownAt = performance.now()
    this.pictures = []
    this.drawnAt = -1
    this.screen.hidden = false
    this.screen.classList.remove('leaving')
    this.screen.style.setProperty('--bag', character.bagLook.colour)
    this.screen.style.setProperty('--pocket', character.bagLook.pocket)
    this.screen.style.setProperty('--stitches', character.bagLook.stitches)
    this.speaker.textContent = character.name
    this.portrait.show(character.portrait, character.colours[0])
    this.speech.textContent = character.lines.bag

    const offer = <T extends Item>(items: T[], draw: (ink: Ink, item: T, u: number) => void): Offer[] =>
      items.map((item) => ({ ...item, draw: (ink, u) => draw(ink, item, u) }))
    const without: Offer = { id: NO_FILTER, name: TEXTS.noFilter, about: character.lines.noFilter, draw: drawNoFilter }
    const paper = this.slot(character, 'paper', offer(bag.papers, drawPaperItem))
    const filter = this.slot(character, 'filter', [...offer(bag.filters, drawFilterItem), without])
    const tobacco = this.slot(character, 'tobacco', offer(bag.tobaccos, drawTobaccoItem))
    // Rolling by hand comes first, because that is the game.
    const tekero =
      bag.tekero &&
      this.slot(character, 'tekero', [{ id: BY_HAND, name: TEXTS.byHand, about: bag.tekero.byHand, draw: (ink, u) => drawByHand(ink, character.hands, u) }, ...offer([bag.tekero], drawTekeroItem)])
    this.slots.replaceChildren(paper.element, filter.element, tobacco.element, ...(tekero ? [tekero.element] : []))

    const caption = document.createElement('span')
    caption.append(bold(TEXTS.lighter), ' ', bag.lighters.map(({ name }) => name).join(' + '))
    this.lighter.replaceChildren(...bag.lighters.map((lighter) => this.picture((ink, u) => drawLighter(ink, lighter, u))), caption)

    this.onPicked = () => {
      const chosen = <T extends Item>(items: T[], id: string) => items.find((item) => item.id === id)
      onPicked({
        paper: chosen(bag.papers, paper.picked())!,
        filter: chosen(bag.filters, filter.picked()) ?? null,
        tobacco: chosen(bag.tobaccos, tobacco.picked())!,
        tekero: (tekero && tekero.picked() !== BY_HAND && bag.tekero) || null,
      })
    }
    // One press of Enter repeats the last choices, like one tap.
    this.go.focus({ preventScroll: true })
  }

  /** Call every frame while open. `time` is in seconds, and `face` is what the Character looks like. */
  draw(time: number, face: Face) {
    this.portrait.look(face)
    const redraw = Math.floor(time * REDRAWS)
    if (redraw === this.drawnAt) return
    this.drawnAt = redraw
    for (const { ink, draw } of this.pictures) {
      const size = ink.fit()
      if (!size) continue
      const u = Math.min(size.width, size.height) / 104
      ink.ctx.clearRect(0, 0, size.width, size.height)
      ink.begin(u, time)
      ink.inside({ x: size.width / 2, y: size.height / 2 }, 0, () => draw(ink, u))
    }
  }

  /** One pocket with everything in it to pick one from. */
  private slot(character: Character, slot: Slot, offers: Offer[]) {
    const key = `${slot}.${character.id}`
    const last = recall(key)
    // What was remembered may not exist any more.
    let picked = offers.find(({ id }) => id === last) ?? offers[0]!

    const element = document.createElement('div')
    element.className = 'slot'
    element.role = 'radiogroup'
    element.ariaLabel = TEXTS.slots[slot]
    const heading = document.createElement('p')
    const name = document.createElement('span')
    name.textContent = picked.name
    heading.append(bold(TEXTS.slots[slot]), ' ', name)
    const items = document.createElement('div')
    items.className = 'items'
    items.style.setProperty('--upright', String(offers.length < 5 ? offers.length : Math.ceil(offers.length / 2)))
    items.style.setProperty('--sideways', String(Math.ceil(offers.length / (offers.length < 3 ? 1 : offers.length < 7 ? 2 : 3))))
    for (const offer of offers) {
      const label = document.createElement('label')
      const input = document.createElement('input')
      input.type = 'radio'
      input.name = slot
      input.checked = offer === picked
      input.ariaLabel = offer.name
      const pick = () => {
        picked = offer
        name.textContent = offer.name
        this.speech.textContent = offer.about
      }
      input.addEventListener('change', () => {
        pick()
        remember(key, offer.id)
      })
      // Tapping what is already picked changes nothing, but the Character still has something to say.
      input.addEventListener('click', pick)
      label.append(input, this.picture(offer.draw))
      items.append(label)
    }
    element.append(heading, items)
    return { element, picked: () => picked.id }
  }

  private picture(draw: Draw) {
    const canvas = document.createElement('canvas')
    this.pictures.push({ ink: new Ink(canvas.getContext('2d')!), draw })
    return canvas
  }

  /** The screen stays in the way of taps until it has faded. */
  private leave() {
    this.open = false
    this.go.blur()
    this.screen.classList.add('leaving')
    setTimeout(() => {
      if (!this.open) this.screen.hidden = true
    }, FADING)
  }
}

function bold(text: string) {
  const element = document.createElement('b')
  element.textContent = `${text}:`
  return element
}
