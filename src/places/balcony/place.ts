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
} satisfies PlaceSettings
