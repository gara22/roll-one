import type { PlaceSettings } from '../place'

export default {
  name: 'Ópium barlang',
  about: 'Bent tilos rágyújtani.',
  order: 1,
  permitsSmoking: false,
  outside: {
    beer: null,
    beerAt: { x: 332, y: 172 },
    colour: '#766a8c',
    warning: {
      name: 'A pultos',
      lines: ['Itt bent nem. Kint.', 'Bent csak a rádió szólhat. Füst kint.', 'Kint. A kapun túl.', 'Az a tábla nem dísz. A többi igen.', 'Bent még mindig nem. Kint még mindig igen.'],
    },
    company: {
      name: 'Valaki',
      picture: 'smoker',
      inhaling: 'smoker-inhaling',
      layer: 'middle',
      x: -138,
      y: 48,
      tall: 212,
      lines: ['Hideg van, mi?', 'A sört ne is keresd. Bent maradt.', 'Hát, ja.', 'Bent van egy autó. Nem én parkoltam oda.', 'Na mindegy.', 'Mindjárt bemegyek. Egy órája mondom.'],
    },
    traffic: [
      { picture: 'taxi', layer: 'far', y: -30, towards: 'right', speed: 430 },
      { picture: 'trabant', layer: 'far', y: -66, towards: 'left', speed: 250 },
      { picture: 'taxi', layer: 'far', y: -30, towards: 'right', speed: 340 },
      { picture: 'trabant', layer: 'far', y: -66, towards: 'left', speed: 290 },
    ],
    surprises: [
      { picture: 'crisps', x: -2, y: -96, says: { name: 'A pultos', line: 'Chips. Nem te kérted, de a tiéd.' } },
      { picture: 'stranger', x: 0, y: 490, leaves: true, says: { name: 'Valaki', line: 'Csak melegítettem a széket.' } },
    ],
    mirages: [
      { picture: 'car', layer: 'far', x: 190, y: -96, when: 'drunk' },
      { picture: 'bin', layer: 'near', x: -96, y: 680, when: 'craving' },
    ],
  },
  beer: { x: 352, y: 12 },
  ashtray: { x: 48, y: 5, rim: '#7fa7b5', bowl: '#4c6b78' },
  colour: '#8a2d33',
  // Something dark with herbs in it.
  shot: { colour: '#3d1a10' },
  server: { from: null, sleeve: '#2b2440', skin: '#e5a77c' },
  mirages: [
    { picture: 'siphons', layer: 'far', x: -236, y: -352, when: 'craving' },
    { picture: 'sign', layer: 'middle', x: 150, y: -300, when: 'craving' },
    { picture: 'car', layer: 'middle', x: 62, y: -180, when: 'drunk' },
    { picture: 'radio-singing', layer: 'middle', x: 152, y: -379, when: 'drunk' },
    { picture: 'radio-left', layer: 'middle', x: -640, y: -417, when: 'drunk' },
    { picture: 'radio-right', layer: 'middle', x: 620, y: -408, when: 'drunk' },
    { picture: 'tv-grinning', layer: 'middle', x: -104, y: -605, when: 'drunk' },
    { picture: 'tv-asleep', layer: 'middle', x: 420, y: -429, when: 'drunk' },
    { picture: 'radio-pleased', layer: 'middle', x: 96, y: -724, when: 'drunk' },
    { picture: 'radio-sleepy', layer: 'middle', x: -330, y: -859, when: 'drunk' },
    { picture: 'tv-nosy', layer: 'middle', x: 380, y: -843, when: 'drunk' },
    { picture: 'radio-shocked', layer: 'middle', x: 20, y: -1141, when: 'drunk' },
  ],
} satisfies PlaceSettings
