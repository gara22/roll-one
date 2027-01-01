import type { Body } from '../body'
import type { Grade } from '../round'
import { SLOPPY, type Verdict } from '../verdict/verdict'

/** The faces of a Portrait. Each is a picture with this name in the folder of the Character. */
const FACES = ['everyday', 'drunk', 'craving', 'terrible'] as const
export type Face = (typeof FACES)[number]

/** The frame that all pictures have, in their own units. */
const FRAME = { left: 0, top: -20, width: 400, height: 440 }

export interface Portrait {
  /** The addresses of the pictures. */
  faces: Record<Face, string>
  /** The square around the face, for where the Portrait is small, in the units of the picture. */
  crop: { x: number; y: number; size: number }
}

const files = import.meta.glob<string>('./*/*.svg', { eager: true, query: '?url', import: 'default' })

/** The Portrait whose pictures are in `folder`. */
export function portraitOf(folder: string, crop: Portrait['crop']): Portrait {
  const find = (face: Face) => {
    const file = files[`./${folder}/${face}.svg`]
    if (!file) throw new Error(`${folder} has no picture called ${face}`)
    return [face, file]
  }
  return { faces: Object.fromEntries(FACES.map(find)), crop }
}

/**
 * The face a Character makes. When several fit, what is going on right now comes first: a terrible Verdict
 * while it is being given (`verdict` is null at any other time) or a Shot that went down badly, then a full Craving, then drunkenness.
 */
export function faceOf({ desperate, step }: Body, verdict: Verdict | null, shot: Grade | null = null): Face {
  if (verdict?.terrible || shot === 'far' || shot === 'worst') return 'terrible'
  if (desperate) return 'craving'
  return step >= SLOPPY ? 'drunk' : 'everyday'
}

/** The small round Portrait beside what a Character says. */
export class RoundPortrait {
  private readonly element: HTMLElement
  private shown: Portrait | null = null
  private face: Face | null = null

  constructor(element: HTMLElement) {
    this.element = element
  }

  /** Shows the Portrait on a background of `colour`. */
  show(portrait: Portrait, colour: string) {
    const { element } = this
    if (portrait === this.shown) return
    this.shown = portrait
    this.face = null
    element.style.backgroundColor = colour
    const { x, y, size } = portrait.crop
    // All of them at once, so that no face has to be loaded when it is needed.
    element.replaceChildren(
      ...FACES.map((face) => {
        const image = new Image()
        image.alt = ''
        image.src = portrait.faces[face]
        image.dataset.face = face
        image.style.width = `${(FRAME.width / size) * 100}%`
        image.style.left = `${((FRAME.left - x) / size) * 100}%`
        image.style.top = `${((FRAME.top - y) / size) * 100}%`
        return image
      }),
    )
  }

  /** Changes the face. Can be called every frame. */
  look(face: Face) {
    if (face === this.face) return
    this.face = face
    for (const image of this.element.children as HTMLCollectionOf<HTMLElement>) image.classList.toggle('shown', image.dataset.face === face)
  }
}
