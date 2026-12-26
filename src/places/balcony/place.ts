import type { PlaceSettings } from '../place'

export default {
  name: 'Erkély',
  about: 'Házibuli. Itt lehet.',
  order: 2,
  permitsSmoking: true,
  outside: null,
  beer: { x: 352, y: 12 },
  ashtray: { x: 48, y: 5, rim: '#d9552f', bowl: '#7d2a1a' },
  colour: '#2c3270',
  server: { from: { x: 232, y: -262 }, sleeve: '#e87bd0', skin: '#c98a5e' },
  mirages: [
    { picture: 'towers', layer: 'far', x: 0, y: -200, when: 'craving' },
    { picture: 'moon', layer: 'far', x: -105, y: -534, when: 'drunk' },
    { picture: 'house', layer: 'far', x: 14, y: -285, when: 'drunk', rocks: 4 },
    { picture: 'neighbour', layer: 'middle', x: 198, y: -570, when: 'drunk', rocks: 6 },
  ],
} satisfies PlaceSettings
