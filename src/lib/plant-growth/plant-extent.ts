import type { PlantModel } from '@plant-genesis/core';

export function measureStemExtent(plant: PlantModel) {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const axis of plant.axes) for (const node of axis.nodes) for (const point of [node.start, node.end]) {
    for (const dimension of ['x', 'y', 'z'] as const) {
      min[dimension] = Math.min(min[dimension], point[dimension]);
      max[dimension] = Math.max(max[dimension], point[dimension]);
    }
  }
  return {
    heightMm: min.z === Infinity ? 0 : max.z - min.z,
    spreadXMm: min.x === Infinity ? 0 : max.x - min.x,
    spreadYMm: min.y === Infinity ? 0 : max.y - min.y,
  };
}
