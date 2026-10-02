import { buildLightField, modelGeometrySurfaces } from './environment.js';
import { modelGeometry } from './geometry.js';
import { measureLeafLight } from './leaf-light.js';
import { advancePlantModelWithResources, type ResourceAdvanceResult, type ResourceCoefficients, type ResourceGrowthOptions } from './resource.js';
import type { PlantSceneConfiguration } from './scene.js';

export type ResourcePlantSceneConfiguration = Omit<PlantSceneConfiguration, 'wood'>;
export type ResourcePlantSceneProvider = (day: number) => ResourcePlantSceneConfiguration;
export type ResourceSceneLightDiagnostic = {
  day: number;
  leafSurfaceMm2: number;
  interceptedAreaMm2: number;
  meanBudExposure: number;
  budSamples: number;
  surfaceCount: number;
  sourceCount: number;
};
export type ResourceSceneResult = ResourceAdvanceResult & { lightDiagnostics: ResourceSceneLightDiagnostic[] };

function validateScene(scene: ResourcePlantSceneConfiguration) {
  if (!scene || typeof scene !== 'object') throw new Error('Invalid resource scene');
  if ('wood' in scene && scene.wood !== undefined) throw new Error('Resource scenes cannot apply unbudgeted wood thickening');
  if (scene.water !== undefined && (!Number.isFinite(scene.water) || scene.water < 0 || scene.water > 1)) throw new Error('Invalid resource scene water');
  if (scene.temperatureC !== undefined && !Number.isFinite(scene.temperatureC)) throw new Error('Invalid resource scene temperature');
}

export function advanceResourcePlantInScene(
  state: Pick<ResourceAdvanceResult, 'plant' | 'resource'>,
  days: number,
  scene: ResourcePlantSceneConfiguration | ResourcePlantSceneProvider,
  coefficients: ResourceCoefficients,
  options?: ResourceGrowthOptions,
): ResourceSceneResult {
  if (typeof scene !== 'function') validateScene(scene);
  const provider = typeof scene === 'function' ? scene : () => scene;
  const lightDiagnostics: ResourceSceneLightDiagnostic[] = [];
  const result = advancePlantModelWithResources(state.plant, days, (plant, day) => {
    const configuration = provider(day);
    validateScene(configuration);
    const geometry = modelGeometry(plant);
    const field = buildLightField({
      sources: configuration.sources, boundary: configuration.boundary,
      surfaces: [...modelGeometrySurfaces(geometry), ...(configuration.obstacles ?? [])],
    });
    const leafLight = measureLeafLight(geometry, field);
    const axes = new Map(plant.axes.map(axis => [axis.id, axis]));
    const buds = plant.buds.filter(bud => bud.state !== 'dead').map(bud => ({
      budId: bud.id, axisId: bud.axisId,
      light: field.sample({ position: axes.get(bud.axisId)!.nodes[bud.nodeIndex].end }),
    }));
    lightDiagnostics.push({
      day, leafSurfaceMm2: leafLight.leafSurfaceMm2, interceptedAreaMm2: leafLight.interceptedAreaMm2,
      meanBudExposure: buds.length ? buds.reduce((sum, bud) => sum + bud.light, 0) / buds.length : 0,
      budSamples: buds.length, surfaceCount: field.surfaceIds.length, sourceCount: field.sourceCount,
    });
    const temperature = configuration.temperatureC ?? plant.definition.optimumTemperature;
    return {
      day, dtDays: 1, leaves: leafLight.leaves, buds,
      waterFactor: configuration.water ?? 1,
      temperatureFactor: Math.max(0, 1 - Math.abs(temperature - plant.definition.optimumTemperature) / plant.definition.temperatureRange),
    };
  }, coefficients, state.resource, options);
  return { ...result, lightDiagnostics };
}
