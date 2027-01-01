import type { PlaceSettings } from '../place'

export default {
  name: 'Mártély',
  about: 'Itt mindent lehet.',
  order: 2,
  permitsSmoking: true,
  outside: null,
  beer: { x: 352, y: 12 },
  // Further right than elsewhere, to stay clear of the bottle.
  ashtray: { x: 94, y: 5, rim: '#d9a441', bowl: '#8a5a22' },
  colour: '#8b8a90',
  // Whoever is lying in the swing.
  server: { from: { x: 392, y: -222 }, sleeve: '#e2683c', skin: '#d99a6c' },
  // Clear pálinka. The one at Baktó is golden.
  shot: { colour: '#eef3f0' },
  mirages: [
    { picture: 'railing-left', layer: 'middle', x: -424, y: -198, when: 'craving' },
    { picture: 'railing-right', layer: 'middle', x: 700, y: -198, when: 'craving' },
    { picture: 'cake', layer: 'near', x: -70, y: -166, when: 'craving' },
    { picture: 'lamp', layer: 'middle', x: 0, y: -614, when: 'drunk' },
    { picture: 'moths-waltzing', layer: 'middle', x: 2, y: -806, when: 'drunk', rocks: 9, hops: 7 },
    { picture: 'moth-hat', layer: 'middle', x: -4, y: -722, when: 'drunk', rocks: 14, hops: 10 },
    { picture: 'moth-left', layer: 'middle', x: -24, y: -640, when: 'drunk', rocks: 8, hops: 9 },
    { picture: 'moth-right', layer: 'middle', x: 28, y: -640, when: 'drunk', rocks: 8, hops: 9 },
    { picture: 'moths-escaped', layer: 'middle', x: -110, y: -298, when: 'drunk', rocks: 7, hops: 4 },
  ],
} satisfies PlaceSettings
