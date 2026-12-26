import type { PlaceSettings } from '../place'

export default {
  name: 'Kocsma',
  about: 'Bent tilos rágyújtani.',
  order: 1,
  permitsSmoking: false,
  outside: { beer: 'plastic cup' },
  beer: { x: 352, y: 12 },
  ashtray: { x: 48, y: 5, rim: '#7fa7b5', bowl: '#4c6b78' },
  colour: '#6b2f28',
  server: { from: null, sleeve: '#f4efe2', skin: '#e5a77c' },
  mirages: [
    { picture: 'clock', layer: 'far', x: 10, y: -407, when: 'drunk', rocks: 7 },
    { picture: 'portrait', layer: 'far', x: 238, y: -402, when: 'drunk' },
    { picture: 'shelf', layer: 'far', x: 0, y: -299, when: 'craving' },
    { picture: 'sign', layer: 'middle', x: -122, y: -254, when: 'drunk', rocks: 6 },
    { picture: 'taps', layer: 'middle', x: 22, y: -256, when: 'craving' },
  ],
} satisfies PlaceSettings
