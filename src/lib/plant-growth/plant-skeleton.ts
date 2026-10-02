import type { PlantModel } from '@plant-genesis/core';
import type { ModelGeometry } from '@plant-genesis/core/geometry';

export function plantSkeletonGeometry(plant: PlantModel): ModelGeometry {
  return {
    stems: plant.axes.flatMap(axis => axis.nodes.map(node => ({
      axisId: axis.id, nodeId: node.id, start: node.start, end: node.end,
      radius: node.radius, young: plant.day - node.bornDay < 70,
    }))),
    stalks: [], leaves: [],
  };
}
