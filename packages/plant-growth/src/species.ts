import type { PlantDefinition, ShootDefinition } from './development.js';

const ordinary: ShootDefinition = {
  internode: [0.65, 0.95], radius: 0.24, phase: 60, interval: 3,
  stemRate: 0.12, leafRate: 0.24, unitNodes: [6, 9], restDays: [28, 48],
  nextType: 'ordinary', curvature: 0.009, upward: 0.013,
  leaf: { slots: 3, leaflets: 1, length: [1.7, 2.2], width: 0.27, form: 'scale', petiole: 0, lifespan: 650 },
  buds: { delay: [18, 35], threshold: [0.2, 0.6], apicalControl: 3, maxLaterals: [1, 2], viability: 360, angle: [32, 62], activity: 0.65, children: [{ type: 'ordinary', weight: 1 }] },
};

export const juniperDefinition: PlantDefinition = {
  id: 'california-juniper-spray-hypothesis-v3', name: 'California juniper', rootType: 'extension',
  direction: { x: 0.88, y: 0.18, z: 0.42 }, optimumTemperature: 22, temperatureRange: 22,
  shoots: {
    extension: { ...structuredClone(ordinary), internode: [1.6, 2.4], radius: 0.38, interval: 2,
      restDays: [20, 30], nextType: 'ordinary', curvature: 0.007, upward: 0.01,
      leaf: { ...ordinary.leaf, length: [2.5, 3.2], width: 0.12, form: 'awl' } },
    ordinary,
  },
};

const compound: ShootDefinition = {
  internode: [18, 28], radius: 1, phase: 137.5, interval: 2,
  stemRate: 0.12, leafRate: 0.18, unitNodes: [9, 14], restDays: [0, 0], nextType: null,
  curvature: 0.0005, upward: 0.002,
  leaf: { slots: 1, leaflets: 3, length: [28, 42], width: 0.42, form: 'broad', petiole: 22, lifespan: 115 },
  buds: { delay: [12, 22], threshold: [0.3, 0.72], apicalControl: 4, maxLaterals: [2, 4], viability: 50, angle: [40, 65], activity: 0.7, children: [{ type: 'branch', weight: 1 }] },
};

export const beanDefinition: PlantDefinition = {
  id: 'bean-vegetative-hypothesis-v3', name: 'Bean', rootType: 'simple', direction: { x: 0, y: 0, z: 1 },
  optimumTemperature: 22, temperatureRange: 22,
  shoots: {
    simple: { ...structuredClone(compound), unitNodes: [1, 1], nextType: 'compound', phase: 90,
      internode: [25, 35], leaf: { ...compound.leaf, slots: 2, leaflets: 1, length: [22, 30], petiole: 12 } },
    compound,
    branch: { ...structuredClone(compound), internode: [12, 20], radius: 0.65, unitNodes: [4, 7], buds: { ...structuredClone(compound.buds), maxLaterals: [0, 1] } },
  },
};
