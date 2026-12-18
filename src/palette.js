// Palette organizzata in rampe di colore per materiale: dall'ombra alla luce.
// Indice 0 = ombra più scura, ultimo = luce. Gli sprite usano queste rampe,
// così è facile cambiare il tono di un materiale in un punto solo.

export const RAMP = {
  // --- Lele
  skin:   [0xc9876c, 0xf1c0a0, 0xffdfc8],
  hair:   [0x0d0a12, 0x1e1826, 0x3c3450],
  hat:    [0x77703e, 0xa69a5a, 0xd2c688],
  band:   [0x3a2e22, 0x5a4632],
  vest:   [0x34462a, 0x55703c, 0x7c9a52],
  shirt:  [0x7a2a2e, 0xae4040, 0xd86a5a],
  jeans:  [0x252f4c, 0x394872, 0x586a9a],
  boots:  [0x38241a, 0x5c3c26, 0x82603c],
  eye:    [0x1a1420],

  // --- Guardiapesca
  uniform: [0x1e3a2e, 0x2f5a44, 0x4a7c5e],
  wardenStripe: [0x1a5a34, 0x2a8a4e, 0x5cc07e],
  beacon: [0x1c3c8a, 0x3a7ae8, 0xa8d8ff],
  hivis: [0xc8b020, 0xf0dc40],

  // --- Jeep e carrello
  jeep: [0x7a8498, 0xb4bccc, 0xe2e6ee, 0xffffff],
  tire: [0x16161e, 0x2a2a34, 0x484856],
  glass: [0x2a4462, 0x4e7aa2, 0x9ccbe8],
  steel: [0x3a3e4a, 0x5e6474, 0x9aa2b2],
  lamp: [0xfff2b8, 0xd0304a],
  concrete: [0x8a8a8e, 0xa8a6a2, 0xc4c0b8],

  // --- Canoa
  canoe: [0xa8501a, 0xe08a1e, 0xffc94a],
  helmet: [0x8a1c2a, 0xd0304a, 0xff7a7a],
  lifevest: [0x2a4a8a, 0x3a72c8, 0x7ab0f0],
  paddle: [0x2a2a34, 0x4a4a58, 0xd8d8e0],

  // --- Barca
  hull:      [0x7c8296, 0xb8bfcd, 0xe6ebf2],
  stripe:    [0x7a1e2c, 0xb03440, 0xe05a5a],
  hullIn:    [0x40444f, 0x5c6274, 0x767e90],
  motor:     [0x15151b, 0x2a2a34, 0x4e4e5e],

  // --- Acqua (dal profondo al bassofondo)
  water: [0x0f3450, 0x124a6a, 0x166786, 0x1a8598, 0x22a1a4, 0x42bcb0, 0x7bd6c2],
  foam:  [0xa8e8dc, 0xe6fff6],

  // --- Terra
  sand:   [0x9a7a52, 0xc2a272, 0xdbc190, 0xefdbae],
  grass:  [0x2b5228, 0x3a6e31, 0x528a3b, 0x71a649, 0x99c45b],
  floor:  [0x203c28, 0x2a4c2f, 0x355c34],
  dirt:   [0x5c402e, 0x7c583e, 0x9c744e, 0xb48c62],
  rock:   [0x3c3c4c, 0x5c5e72, 0x82849e, 0xb2b4ca],

  // --- Vegetazione
  pine:   [0x112e28, 0x1a4433, 0x265c3e, 0x37784a, 0x569858],
  larch:  [0x3a5822, 0x587c2c, 0x7ea23a, 0xa6c252],
  leaf:   [0x234e2a, 0x336a30, 0x4a8a38, 0x72aa48, 0x9aca5c],
  trunk:  [0x38231a, 0x583a26, 0x7a5434],
  reed:   [0x485824, 0x6c7e30, 0x98a644, 0xc2b25c],
  cattail:[0x4a2c1c, 0x6e4228],
  flower: [0xf4f0e6, 0xffd166, 0xb88ae0, 0xef7a8a],

  // --- Sfondo
  mtnFar:  [0x4a5888, 0x6676a6, 0x8a9ac6],
  snow:    [0xb6c4e2, 0xdce5f6, 0xffffff],
  mtnMid:  [0x2c4a54, 0x3c6462, 0x54806c, 0x749e78],
  mtnNear: [0x14322a, 0x1d4430, 0x2a5a3a, 0x3a7046],
  wall:    [0xb6ae9e, 0xdfd7c6, 0xf6f0e4],
  roof:    [0x5a2e26, 0x8a4434, 0xb05a40],
  cloud:   [0xaebcd8, 0xdfe8f4, 0xffffff],

  // --- Pesci
  perch:      [0x445220, 0x76862e, 0xb2b64a, 0xe8e2a0],
  perchBar:   [0x262e14],
  perchFin:   [0xbc4420, 0xec7a3a],
  trout:      [0x46574a, 0x6c7e66, 0xa8b4b0, 0xdce2de],
  troutPink:  [0xd8788a, 0xf2a2ac],
  troutSpot:  [0x1c1c24],

  // --- Varie
  sun:  [0xf0902a, 0xffc94a, 0xfff2a8],
  moon: [0x9aa4c8, 0xdfe6fa],
  bird: [0x262230, 0x3e384c],
  dragonfly: [0x1a6a9a, 0x3ab0d8, 0xbfeaf6],
};

// Colori dell'interfaccia.
export const UI = {
  panel: 0x121828,
  panelAlpha: 0.74,
  border: 0x3c4a72,
  text: 0xf4f0e6,
  dim: 0x9aa4c0,
  accent: 0xffd166,
  good: 0x6fd08c,
  warn: 0xffa94d,
  bad: 0xef6461,
  barBg: 0x232c44,
};

// --- Ciclo giorno/notte -----------------------------------------------------
// t va da 0 (alba, 06:00) a 1 (tramonto, 20:00). I valori sono interpolati tra i keyframe.
//   skyTop/skyBottom: gradiente del cielo dietro le montagne
//   lightTop/lightBottom: filtro moltiplicativo su tutta la scena (bianco = nessun effetto)
//   glow/glowAlpha: luce calda additiva da un lato dello schermo (alba a est, tramonto a ovest)
//   water: tinta dell'acqua (riflesso del cielo)
//   cloud: tinta delle nuvole
//   mist: nebbiolina sul lago, rays: raggi di luce
export const DAY_KEYS = [
  { t: 0.00, skyTop: 0x34447e, skyBottom: 0xf2a08a, lightTop: 0xa49cd6, lightBottom: 0xd6aec0, glow: 0xff8a50, glowAlpha: 0.10, water: 0xd2c4e6, cloud: 0xf2b4bc, mist: 0.38, rays: 0.00 },
  { t: 0.06, skyTop: 0x5a86cc, skyBottom: 0xffcca4, lightTop: 0xf6dccc, lightBottom: 0xffd4bc, glow: 0xffa060, glowAlpha: 0.14, water: 0xeedcea, cloud: 0xffd8c8, mist: 0.30, rays: 0.22 },
  { t: 0.18, skyTop: 0x4a96e6, skyBottom: 0xb6e2f8, lightTop: 0xffffff, lightBottom: 0xffffff, glow: 0xffd090, glowAlpha: 0.03, water: 0xffffff, cloud: 0xffffff, mist: 0.08, rays: 0.08 },
  { t: 0.26, skyTop: 0x3c8ee8, skyBottom: 0xc2eafe, lightTop: 0xffffff, lightBottom: 0xffffff, glow: 0xffffff, glowAlpha: 0.00, water: 0xffffff, cloud: 0xffffff, mist: 0.00, rays: 0.00 },
  { t: 0.76, skyTop: 0x3c8ee8, skyBottom: 0xc2eafe, lightTop: 0xffffff, lightBottom: 0xffffff, glow: 0xffffff, glowAlpha: 0.00, water: 0xffffff, cloud: 0xffffff, mist: 0.00, rays: 0.00 },
  { t: 0.88, skyTop: 0x5c62b0, skyBottom: 0xffa860, lightTop: 0xffdcb4, lightBottom: 0xffc49a, glow: 0xff8838, glowAlpha: 0.16, water: 0xffe2c4, cloud: 0xffbc94, mist: 0.00, rays: 0.20 },
  { t: 0.95, skyTop: 0x3c3a80, skyBottom: 0xf07850, lightTop: 0xd8b0c0, lightBottom: 0xf0a080, glow: 0xff6030, glowAlpha: 0.14, water: 0xf0c8c8, cloud: 0xe898a0, mist: 0.05, rays: 0.08 },
  { t: 1.00, skyTop: 0x22204a, skyBottom: 0xc85a54, lightTop: 0x8a7cc0, lightBottom: 0xa880a8, glow: 0xff4020, glowAlpha: 0.06, water: 0xc8b4dc, cloud: 0x9a88b8, mist: 0.12, rays: 0.00 },
];
