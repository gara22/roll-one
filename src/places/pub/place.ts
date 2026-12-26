import type { PlaceSettings } from '../place'

export default {
  name: 'Kocsma',
  about: 'Bent tilos rágyújtani.',
  order: 1,
  permitsSmoking: false,
  outside: {
    beer: 'plastic cup',
    beerAt: { x: 332, y: 172 },
    colour: '#262c66',
    warning: {
      name: 'A pultos',
      lines: ['Itt bent nem. Kint.', 'Bent nem lehet. Kint lehet.', 'Kint. Az ajtó túloldalán.', 'Az a tábla nem dísz. Kint.', 'Bent még mindig nem. Kint még mindig igen.'],
    },
    company: {
      name: 'Valaki',
      picture: 'smoker',
      inhaling: 'smoker-inhaling',
      layer: 'middle',
      x: -34,
      y: 62,
      tall: 212,
      lines: ['Hideg van, mi?', 'Tegnap is hideg volt.', 'Hát, ja.', 'Nyáron jobb.', 'Na mindegy.', 'Bent melegebb van.'],
    },
    traffic: [
      { picture: 'taxi', layer: 'far', y: -34, towards: 'right', speed: 430 },
      { picture: 'trabant', layer: 'far', y: -100, towards: 'left', speed: 250 },
      { picture: 'bus', layer: 'far', y: -32, towards: 'right', speed: 380 },
      { picture: 'trabant', layer: 'far', y: -100, towards: 'left', speed: 290 },
    ],
    surprises: [
      { picture: 'crisps', x: -2, y: -96, says: { name: 'A pultos', line: 'Chips. Nem te kérted, de a tiéd.' } },
      { picture: 'stranger', x: 0, y: 490, leaves: true, says: { name: 'Valaki', line: 'Csak melegítettem a széket.' } },
    ],
    mirages: [
      { picture: 'moon', layer: 'far', x: 150, y: -857, when: 'drunk' },
      { picture: 'lamp', layer: 'middle', x: 90, y: -478, when: 'drunk', rocks: 5 },
      { picture: 'bollard', layer: 'middle', x: -280, y: 30, when: 'craving' },
      { picture: 'bollard', layer: 'middle', x: -72, y: 30, when: 'craving' },
      { picture: 'bollard', layer: 'middle', x: 98, y: 30, when: 'craving' },
      { picture: 'bollard', layer: 'middle', x: 268, y: 30, when: 'craving' },
    ],
  },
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
