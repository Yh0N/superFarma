import { LAYOUT } from './layout.js'

const ESTANTE_Z = -2.6

export const UNITS = [
  // Pared del fondo (ahora derecha): 1 abierto + 5 con cajones
  ...[1, 2, 3, 4, 5, 6].map((n, i) => ({
    kind: 'estante',
    type: i === 0 ? 'abierto' : 'cajones',
    name: i === 0 ? 'Estante abierto 1' : `Estante ${i}`,
    top: true,
    position: [-2.55 + (i === 0 ? 0 : 6 - i) * 1.0, 0, ESTANTE_Z],
    rotation: [0, 0, 0],
  })),

  // Estante suelto hacia la pared de atrás
  {
    kind: 'estante',
    type: 'abierto',
    name: 'Estante abierto 2',
    top: true,
    position: [-3.74, 0, -2.0],
    rotation: [0, Math.PI / 2, 0],
  },

  // Estante pegado a la pared de la izquierda
  {
    kind: 'estante',
    type: 'abierto',
    name: 'Estante abierto 3',
    top: true,
    position: [-1.9, 0, 2.8],
    rotation: [0, Math.PI, 0],
  },

  // Estante en la bodega: arrimado a la pared de SuperFarma, mirando hacia la izquierda
  {
    kind: 'estante',
    type: 'abierto',
    name: 'Estante abierto 4',
    repisas: 4,
    top: true,
    position: [-4.5, 0, 0.4],
    rotation: [0, 0, 0],
  },

  // Vitrinas estándar del mostrador
  ...LAYOUT.vitrinas.map((v, i) => ({
    kind: 'vitrina',
    name: `Vitrina ${i + 1}`,
    width: LAYOUT.vitrinaCerrada.width,
    height: LAYOUT.vitrinaCerrada.height,
    repisas: LAYOUT.vitrinaCerrada.repisas,
    position: [v.x, 0, LAYOUT.vitrinaCerrada.z],
    rotation: [0, 0, 0],
  })),

  // Vitrina del pasillo
  {
    kind: 'vitrina',
    name: 'Vitrina 4',
    width: 1.65,
    height: 0.8,
    repisas: 3,
    position: [3.4, 0, -1.95],
    rotation: [0, Math.PI / 2, 0],
  },

  // Vitrinas de la pared izquierda
  {
    kind: 'vitrina',
    name: 'Vitrina 5',
    width: 0.95,
    height: 2.0,
    repisas: 5,
    position: [-0.8, 0, 2.735],
    rotation: [0, Math.PI, 0],
  },
  {
    kind: 'vitrina',
    name: 'Vitrina 6',
    width: 0.6,
    height: 2.0,
    repisas: 5,
    position: [0.155, 0, 2.735],
    rotation: [0, Math.PI, 0],
  },
  {
    kind: 'vitrina',
    name: 'Vitrina 7',
    width: 0.95,
    height: 2.0,
    repisas: 5,
    position: [2.75, 0, 2.735],
    rotation: [0, Math.PI, 0],
  },
]
