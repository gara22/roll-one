import type { Backdrop, Layers } from './draw/backdrop'
import { Ink } from './draw/ink'
import { imageOf } from './draw/paper'
import { HANDWRITING, sceneSteps, type Shot, SIZE, snapshotSteps } from './draw/snapshot'
import type { Place } from './places/place'
import { toPng } from './png'

const FILE_NAME = `${import.meta.env.VITE_GAME_NAME.toLowerCase().replaceAll(' ', '-')}.png`

/** Lets the game draw a frame, so that a lot of work does not make it stutter. */
const breather = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)))

const loaded = (image: HTMLImageElement) =>
  image.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        for (const type of ['load', 'error']) image.addEventListener(type, () => resolve(), { once: true })
      })

const newSheet = () => new Ink(Object.assign(document.createElement('canvas'), SIZE).getContext('2d')!)

/**
 * Takes the snapshot of the finished cigarette and keeps it as a file, because sharing has to start
 * straight from a tap and making the file takes a moment.
 */
export class Camera {
  /** The file of the last shot, or null while there is none yet. */
  file: File | null = null
  /** Resolves to that file as soon as it is there, or to null if it cannot be made. */
  ready: Promise<File | null> = Promise.resolve(null)

  /** Whether there is no hope for a file of the last shot. */
  failed = false

  // Both are used again for every picture, so that memory does not grow.
  private readonly scene = newSheet()
  private readonly sheet = newSheet()
  private sceneDrawn: Promise<void> = Promise.resolve()
  private place: Place | null = null
  private shot: Shot | null = null

  /** Draws what every picture in a Place has in common, a little at a time. */
  aimAt(place: Place, backdrop: Backdrop) {
    this.forget()
    if (place === this.place) return
    this.place = place
    this.sceneDrawn = this.drawScene(place, backdrop.load(place).layers)
  }

  /** Takes a picture, unless the last one was the same. */
  take(shot: Shot) {
    if (shot.verdict === this.shot?.verdict && shot.beers === this.shot.beers) return
    this.shot = shot
    this.file = null
    this.failed = false
    this.ready = this.develop(shot).catch((problem) => {
      console.error(problem)
      this.failed = true
      return null
    })
  }

  forget() {
    this.shot = this.file = null
    this.ready = Promise.resolve(null)
  }

  private async drawScene(place: Place, layers: Layers) {
    // The letters ő and ű come in a file of their own.
    const fonts = [`700 40px ${HANDWRITING}`, '400 40px "Titan One"'].map((font) => document.fonts.load(font, 'aáőű'))
    await Promise.allSettled([...fonts, ...Object.values(layers).map(loaded)])
    for (const step of sceneSteps(this.scene, place, layers)) {
      await breather()
      // The player has gone somewhere else in the meantime.
      if (place !== this.place) return
      step()
    }
  }

  private async develop(shot: Shot): Promise<File | null> {
    await this.sceneDrawn
    const { picture } = shot.supplies.paper
    if (picture) await loaded(imageOf(picture))
    for (const step of snapshotSteps(this.sheet, this.scene.ctx.canvas, shot)) {
      await breather()
      // Another picture has been taken since, which is the one to wait for.
      if (shot !== this.shot) return this.ready
      step()
    }
    const blob = await toPng(this.sheet.ctx.canvas)
    if (shot !== this.shot) return this.ready
    if (!blob) throw new Error('The browser made no picture')
    return (this.file = new File([blob], FILE_NAME, { type: 'image/png' }))
  }
}
