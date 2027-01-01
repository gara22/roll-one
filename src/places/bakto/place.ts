import type { PlaceSettings } from '../place'

export default {
  name: 'Baktó',
  about: 'Fa van, pohár van, hamutál is akad.',
  order: 3,
  permitsSmoking: true,
  outside: null,
  host: 'karezs',
  beer: { x: 352, y: 12 },
  // Further right than elsewhere, to stay clear of the cups.
  ashtray: { x: 94, y: 5, rim: '#5f8f86', bowl: '#37544f' },
  colour: '#7d4a3c',
  // Somebody behind the woodpile, through the gap in it.
  server: { from: { x: 330, y: -250 }, sleeve: '#3f6f9c', skin: '#e5a77c' },
  // Golden pálinka. The one at Mártély is clear.
  shot: '#f0cf72',
  mirages: [
    { picture: 'log-grinning', layer: 'middle', x: -118, y: -217, when: 'drunk', rocks: 6 },
    { picture: 'log-worried', layer: 'middle', x: 8, y: -214, when: 'drunk', rocks: 8 },
    { picture: 'log-shocked', layer: 'middle', x: 128, y: -219, when: 'drunk', rocks: 7 },
    { picture: 'pot-singing', layer: 'middle', x: 160, y: -389, when: 'drunk', rocks: 7, hops: 4 },
    { picture: 'cups-swaying', layer: 'near', x: -166, y: -143, when: 'drunk', rocks: 7 },
    { picture: 'woodpile-cigarettes', layer: 'middle', x: 0, y: -88, when: 'craving' },
    { picture: 'pipe-cigarette', layer: 'middle', x: 347, y: -562, when: 'craving' },
  ],
} satisfies PlaceSettings
