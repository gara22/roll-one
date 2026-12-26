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
} satisfies PlaceSettings
