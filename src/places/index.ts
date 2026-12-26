import type { Pictures, Place, PlaceSettings } from './place'

// Every folder here is a Place; nothing else needs to know about it. See the README for the format.
const settings = import.meta.glob<PlaceSettings>('./*/place.ts', { eager: true, import: 'default' })
const files = import.meta.glob<string>('./**/{far,middle,near}.{svg,webp,png,jpg}', { eager: true, query: '?url', import: 'default' })
const mirages = import.meta.glob<string>('./*/mirages/*.{svg,webp,png,jpg}', { eager: true, query: '?url', import: 'default' })

function picturesIn(folder: string): Pictures {
  const find = (layer: keyof Pictures) => {
    const path = Object.keys(files).find((file) => file.startsWith(`${folder}/${layer}.`))
    if (!path) throw new Error(`${folder} has no picture called ${layer}`)
    return files[path]!
  }
  return { far: find('far'), middle: find('middle'), near: find('near') }
}

function miragesIn(folder: string, { mirages: wanted }: PlaceSettings) {
  return Object.fromEntries(
    wanted.map(({ picture }) => {
      const path = Object.keys(mirages).find((file) => file.startsWith(`${folder}/mirages/${picture}.`))
      if (!path) throw new Error(`${folder} has no mirage called ${picture}`)
      return [picture, mirages[path]!]
    }),
  )
}

/** All Places by the name of their folder, in the order they are offered. */
export const PLACES: Record<string, Place> = Object.fromEntries(
  Object.entries(settings)
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([path, place]) => {
      const folder = path.slice(0, path.lastIndexOf('/'))
      return [folder.slice(2), { ...place, pictures: picturesIn(folder), miragePictures: miragesIn(folder, place) }]
    }),
)
