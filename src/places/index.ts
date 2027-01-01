import type { Files, Layer, Mirage, Outside, OutsideSettings, Place, PlaceSettings, Scenery } from './place'
import { MOODS } from '../pourer'

// Every folder here is a Place; nothing else needs to know about it. See the README for the format.
const settings = import.meta.glob<PlaceSettings>('./*/place.ts', { eager: true, import: 'default' })
const files = import.meta.glob<string>('./**/*.{svg,webp,png,jpg}', { eager: true, query: '?url', import: 'default' })

/** The address of the picture `name` in `folder`, whatever kind of file it is. */
function find(folder: string, name: string) {
  const path = Object.keys(files).find((file) => file.startsWith(`${folder}/${name}.`))
  if (!path) throw new Error(`${folder} has no picture called ${name}`)
  return files[path]!
}

const findAll = (folder: string, names: string[]): Files => Object.fromEntries(names.map((name) => [name, find(folder, name)]))

const sceneryIn = (folder: string, mirages: Mirage[]): Pick<Scenery, 'pictures' | 'miragePictures'> => ({
  pictures: findAll(folder, ['far', 'middle', 'near']) as Record<Layer, string>,
  miragePictures: findAll(
    `${folder}/mirages`,
    mirages.map(({ picture }) => picture),
  ),
})

function outsideIn(folder: string, outside: OutsideSettings): Outside {
  const { company, traffic, mirages } = outside
  const figures = traffic.map(({ picture }) => picture)
  if (company) figures.push(company.picture, company.inhaling)
  return { ...outside, ...sceneryIn(folder, mirages), figurePictures: findAll(`${folder}/figures`, figures) }
}

function placeIn(folder: string, { outside, ...place }: PlaceSettings): Place {
  if (!place.permitsSmoking && !outside) throw new Error(`${folder} needs an Outside, or nobody can smoke there`)
  return {
    ...place,
    ...sceneryIn(folder, place.mirages),
    figurePictures: findAll(`${folder}/surprises`, outside?.surprises.map(({ picture }) => picture) ?? []),
    pourerPictures: place.pourer ? findAll(`${folder}/pourer`, MOODS) : {},
    outside: outside && outsideIn(`${folder}/outside`, outside),
  }
}

/** All Places by the name of their folder, in the order they are offered. */
export const PLACES: Record<string, Place> = Object.fromEntries(
  Object.entries(settings)
    .sort(([, a], [, b]) => a.order - b.order)
    .map(([path, place]) => {
      const folder = path.slice(0, path.lastIndexOf('/'))
      return [folder.slice(2), placeIn(folder, place)]
    }),
)
