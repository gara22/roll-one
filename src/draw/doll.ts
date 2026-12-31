import type { Character } from '../character'

/** The part of the world that a Portrait shows, and the one that whoever stands shows below it, in its own units. */
const PORTRAIT = { top: -20, height: 440 }
const BELOW = { top: 390, height: 370 }
const WIDTH = 400
/** Pixels per unit of the pictures as they are kept. Nobody is shown larger than this. */
const SHARP = 2

type Mood = 'everyday' | 'drunk'
type Part = 'body' | 'below' | 'back' | 'head'

/** One part of a Doll: the picture, and the same at the size it last had on the screen, because shrinking it every frame is slow. */
interface Piece {
  picture: HTMLCanvasElement
  top: number
  height: number
  small: HTMLCanvasElement | null
  /** Pixels per unit of `small`. */
  sharpness: number
}

const sources = import.meta.glob<string>('../portraits/*/{everyday,drunk}.svg', { eager: true, query: '?raw', import: 'default' })
const dolls = new Map<string, Doll>()

/**
 * Somebody who can be moved, cut from their Portrait. In its file, `head` turns, and so does `back`,
 * which is behind the neck. `busy` is left out, because they need their hands and mouth. `standing` is
 * what is only seen of somebody on their feet. Everything else is the body.
 */
export class Doll {
  private readonly pieces = new Map<string, Piece>()

  private constructor(folder: string) {
    this.load(folder)
  }

  /** The Doll of a Character, whose Portrait is in a folder named after their `id`. */
  static of({ id }: Character) {
    const doll = dolls.get(id) ?? new Doll(id)
    dolls.set(id, doll)
    return doll
  }

  /** Draws a part in the units of the Portrait. `size` is how many screen pixels one of them takes. Nothing appears until it is ready. */
  draw(ctx: CanvasRenderingContext2D, part: Part, mood: Mood, size: number) {
    const piece = this.pieces.get(part === 'body' || part === 'below' ? part : `${part} ${mood}`)
    if (piece) ctx.drawImage(size < SHARP ? this.shrink(piece, size) : piece.picture, 0, piece.top, WIDTH, piece.height)
  }

  private shrink(piece: Piece, size: number) {
    if (piece.small && Math.abs(piece.sharpness / size - 1) < 0.04) return piece.small
    const small = (piece.small ??= document.createElement('canvas'))
    small.width = Math.ceil(WIDTH * size)
    small.height = Math.ceil(piece.height * size)
    const ctx = small.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(piece.picture, 0, 0, small.width, small.height)
    piece.sharpness = size
    return small
  }

  private load(folder: string) {
    for (const mood of ['everyday', 'drunk'] as const) {
      const source = sources[`../portraits/${folder}/${mood}.svg`]
      if (!source) throw new Error(`${folder} has no picture called ${mood}`)
      const all = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement.querySelector('g')!
      all.querySelector('#busy')?.remove()
      const take = (id: string) => {
        const part = all.querySelector(`:scope > #${id}`)
        part?.remove()
        part?.removeAttribute('display')
        return part ? new XMLSerializer().serializeToString(part) : ''
      }
      this.paint(`head ${mood}`, take('head'), PORTRAIT)
      this.paint(`back ${mood}`, take('back'), PORTRAIT)
      const standing = take('standing')
      if (mood !== 'everyday') continue
      this.paint('below', standing, BELOW)
      this.paint('body', all.innerHTML, PORTRAIT)
    }
  }

  private paint(name: string, content: string, { top, height }: typeof PORTRAIT) {
    if (!content) return
    const image = new Image()
    image.onload = () => {
      const picture = document.createElement('canvas')
      picture.width = WIDTH * SHARP
      picture.height = height * SHARP
      picture.getContext('2d')!.drawImage(image, 0, 0, picture.width, picture.height)
      this.pieces.set(name, { picture, top, height, small: null, sharpness: 0 })
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SHARP}" height="${height * SHARP}" viewBox="0 ${top} ${WIDTH} ${height}"><g stroke-linecap="round" stroke-linejoin="round">${content}</g></svg>`
    image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  }
}
