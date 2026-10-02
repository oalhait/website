import type { PlantDefinition, ShootDefinition } from './development.js';

const juniperFoliage: ShootDefinition = {
  activity: 0.7,
  role: 'foliage',
  internode: [0.65, 0.95],
  radius: 0.19,
  phase: 60,
  interval: 3,
  stemRate: 0.12,
  leafRate: 0.24,
  unitNodes: [6, 9],
  restDays: [28, 48],
  nextType: 'ordinary',
  curvature: 0.009,
  upward: 0.013,
  leaf: { slots: 3, leaflets: 1, length: [1.7, 2.2], width: 0.5, form: 'scale', petiole: 0, lifespan: 650 },
  buds: {
    delay: [25, 45],
    threshold: [0.28, 0.65],
    apicalControl: 3,
    maxLaterals: [0, 1],
    viability: 360,
    angle: [32, 62],
    activity: 1,
    children: [{ type: 'ordinary', weight: 1 }],
  },
};

const juniperExtension: ShootDefinition = {
  ...structuredClone(juniperFoliage),
  activity: 0.85,
  role: 'framework',
  internode: [2.5, 3.8],
  radius: 0.22,
  interval: 3,
  unitNodes: [4, 6],
  restDays: [18, 32],
  nextType: 'extension',
  curvature: 0.004,
  upward: 0.006,
  leaf: { ...juniperFoliage.leaf, length: [2.8, 3.7], width: 0.4, form: 'awl' },
  buds: {
    ...structuredClone(juniperFoliage.buds),
    delay: [18, 35],
    threshold: [0.25, 0.65],
    maxLaterals: [1, 3],
    children: [{ type: 'ordinary', weight: 1 }],
  },
};

const juniperLeader: ShootDefinition = {
  ...structuredClone(juniperExtension),
  activity: 1,
  role: 'leader',
  nextType: 'leader',
  buds: {
    ...structuredClone(juniperExtension.buds),
    maxLaterals: [1, 2],
    children: [{ type: 'extension', weight: 1 }],
  },
};

export const youngJuniperDefinition: PlantDefinition = {
  id: 'young-california-juniper-hypothesis',
  name: 'Young California juniper (hypothesis)',
  rootType: 'leader',
  activityMode: 'shoot-type',
  direction: { x: 0.02, y: 0.01, z: 1 },
  optimumTemperature: 22,
  temperatureRange: 22,
  shoots: { leader: juniperLeader, extension: juniperExtension, ordinary: juniperFoliage },
};

const lemonLateral: ShootDefinition = {
  activity: 0.72,
  role: 'lateral',
  internode: [12, 22],
  radius: 0.3,
  phase: 135,
  interval: 3,
  stemRate: 0.1,
  leafRate: 0.14,
  unitNodes: [4, 7],
  restDays: [38, 62],
  nextType: 'lateral',
  curvature: 0.005,
  upward: 0.012,
  leaf: { slots: 1, leaflets: 1, length: [65, 120], width: 0.48, form: 'broad', petiole: 12, lifespan: 360 },
  buds: {
    delay: [22, 42],
    threshold: [0.24, 0.58],
    apicalControl: 4.5,
    maxLaterals: [0, 1],
    viability: 300,
    angle: [30, 70],
    activity: 1,
    children: [{ type: 'lateral', weight: 1 }],
  },
};

const lemonFlush: ShootDefinition = {
  ...structuredClone(lemonLateral),
  activity: 0.88,
  role: 'flush',
  internode: [18, 32],
  radius: 0.34,
  unitNodes: [4, 6],
  restDays: [45, 78],
  nextType: 'flush',
  curvature: 0.003,
  upward: 0.016,
  leaf: { ...lemonLateral.leaf, length: [65, 120], lifespan: 420 },
  buds: {
    ...structuredClone(lemonLateral.buds),
    delay: [20, 38],
    threshold: [0.22, 0.52],
    apicalControl: 5,
    maxLaterals: [1, 2],
    children: [{ type: 'lateral', weight: 1 }],
  },
};

const lemonLeader: ShootDefinition = {
  ...structuredClone(lemonFlush),
  activity: 1,
  role: 'leader',
  internode: [14, 26],
  radius: 0.38,
  unitNodes: [3, 5],
  restDays: [48, 84],
  nextType: 'flush',
  curvature: 0.0025,
  upward: 0.02,
  leaf: { ...lemonFlush.leaf, length: [65, 115], lifespan: 480 },
  buds: {
    ...structuredClone(lemonFlush.buds),
    delay: [24, 44],
    threshold: [0.24, 0.55],
    apicalControl: 6,
    maxLaterals: [1, 2],
    children: [{ type: 'lateral', weight: 1 }],
  },
};

export const youngLemonDefinition: PlantDefinition = {
  id: 'young-lisbon-lemon-hypothesis',
  name: 'Young Lisbon lemon (hypothesis)',
  rootType: 'leader',
  activityMode: 'shoot-type',
  direction: { x: 0.06, y: 0.04, z: 1 },
  optimumTemperature: 24,
  temperatureRange: 18,
  shoots: { leader: lemonLeader, flush: lemonFlush, lateral: lemonLateral },
};
