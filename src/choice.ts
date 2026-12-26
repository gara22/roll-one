import { type Character, CHARACTERS } from './character'
import { drawOpenHands } from './draw/hands'
import { Ink } from './draw/ink'
import { recall, remember } from './memory'
import { PLACES } from './places'
import type { Place } from './places/place'
import { TEXTS } from './texts'

/** Milliseconds in which the chosen picture grows, and in which it then fades to the table. */
const GROWING = 420
const FADING = 250
/** A new screen ignores taps this long, so a double tap does not choose twice. */
const SETTLING = 300

/** One full-screen picture to choose. */
interface Card {
  name: string
  about: string
  /** Puts the picture in the card. */
  picture(into: HTMLElement): void
}

/** The two choices that start the game: first the Place, then the Character. */
export class Choice {
  /** Whether the player is choosing now. */
  open = false

  private readonly screen = document.getElementById('choice')!
  private readonly name = document.getElementById('name')!
  private readonly question = document.getElementById('question')!
  private readonly cards = document.getElementById('cards')!
  private readonly onTap: () => void
  private readonly onChosen: (place: Place, character: Character) => void
  /** The pictures that are drawn in code, which move a little. */
  private hands: { ink: Ink; character: Character }[] = []

  constructor(onTap: () => void, onChosen: (place: Place, character: Character) => void) {
    this.onTap = onTap
    this.onChosen = onChosen
    this.name.textContent = import.meta.env.VITE_GAME_NAME
  }

  start() {
    this.open = true
    this.screen.hidden = false
    this.screen.classList.remove('leaving')
    this.name.hidden = false
    this.ask('place', TEXTS.choosePlace, PLACES, (place) => this.placeCard(place), (place) => {
      this.name.hidden = true
      this.ask('character', TEXTS.chooseCharacter, CHARACTERS, (character) => this.characterCard(character), (character) => {
        this.leave()
        this.onChosen(place, character)
      })
    })
  }

  /** Call every frame while open. `time` is in seconds. */
  draw(time: number) {
    const ratio = Math.min(2, window.devicePixelRatio)
    for (const { ink, character } of this.hands) {
      const { canvas } = ink.ctx
      const { clientWidth, clientHeight } = canvas
      if (!clientWidth || !clientHeight) continue
      const width = Math.round(clientWidth * ratio)
      const height = Math.round(clientHeight * ratio)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      ink.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      drawOpenHands(ink, character, clientWidth, clientHeight, time)
    }
  }

  /** Shows one card for each of `options` and marks the one chosen last time. */
  private ask<T>(key: string, question: string, options: Record<string, T>, toCard: (option: T) => Card, onPick: (option: T) => void) {
    const last = recall(key)
    const shownAt = performance.now()
    this.hands = []
    this.question.textContent = question
    this.cards.classList.remove('chosen')
    this.cards.style.setProperty('--cards', String(Object.keys(options).length))
    this.cards.replaceChildren(
      ...Object.entries(options).map(([id, option]) => {
        const card = toCard(option)
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'card'
        card.picture(button)
        const label = document.createElement('span')
        label.className = 'label'
        const name = document.createElement('b')
        name.textContent = card.name
        label.append(name, ' ', card.about)
        button.append(label)
        if (id === last) {
          const mark = document.createElement('small')
          mark.textContent = TEXTS.chosenLast
          button.append(mark)
        }
        button.addEventListener('click', () => {
          this.onTap()
          if (this.cards.classList.contains('chosen') || performance.now() - shownAt < SETTLING) return
          remember(key, id)
          this.cards.classList.add('chosen')
          button.classList.add('this')
          setTimeout(() => onPick(option), GROWING)
        })
        return button
      }),
    )
    // The next Tab goes to the first card, and a screen reader reads the question.
    this.question.focus({ preventScroll: true })
  }

  /** The screen stays in the way of taps until it has faded. */
  private leave() {
    this.open = false
    this.screen.classList.add('leaving')
    setTimeout(() => {
      this.screen.hidden = true
      this.cards.replaceChildren()
    }, FADING)
  }

  private placeCard({ name, about, colour, pictures }: Place): Card {
    return {
      name,
      about,
      picture(into) {
        const view = document.createElement('span')
        view.className = 'view'
        view.style.backgroundColor = colour
        view.style.backgroundImage = [pictures.near, pictures.middle, pictures.far].map((file) => `url("${file}")`).join()
        into.append(view)
      },
    }
  }

  private characterCard(character: Character): Card {
    return {
      name: character.name,
      about: character.about,
      picture: (into) => {
        const canvas = document.createElement('canvas')
        into.append(canvas)
        this.hands.push({ ink: new Ink(canvas.getContext('2d')!), character })
      },
    }
  }
}
