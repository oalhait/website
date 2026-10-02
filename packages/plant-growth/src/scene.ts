import type { DirectionalLight, LightSurfaceInput } from './environment.js';
import { buildLightField, modelGeometrySurfaces } from './environment.js';
import { advancePlantModel, type EnvironmentProvider, type PlantModel } from './development.js';
import { modelGeometry } from './geometry.js';
import { applyWoodThickening, measureWoodSupport, type WoodThickeningOptions } from './wood.js';

export type PlantSceneConfiguration = {
  readonly sources: readonly DirectionalLight[];
  readonly boundary?: number;
  readonly obstacles?: readonly LightSurfaceInput[];
  readonly water?: number;
  readonly temperatureC?: number;
  readonly wood?: WoodThickeningOptions;
};

export type PlantSceneProvider = (day: number) => PlantSceneConfiguration;

export type PlantSceneLightSummary = {
  readonly samples: number;
  readonly min: number;
  readonly max: number;
  readonly mean: number;
  readonly boundary: number;
  readonly surfaceCount: number;
  readonly sourceCount: number;
};

export type PlantSceneStepDiagnostic = {
  readonly day: number;
  readonly light: PlantSceneLightSummary;
  readonly leafSurfaceMm2?: number;
  readonly supportedLeafSurfaceMm2?: number;
};

export type PlantSceneResult = {
  readonly plant: PlantModel;
  readonly diagnostics: readonly PlantSceneStepDiagnostic[];
};

function assertScene(scene: PlantSceneConfiguration): PlantSceneConfiguration {
  if (!scene || typeof scene !== 'object' || !Array.isArray(scene.sources) || scene.sources.length === 0) {
    throw new Error('Invalid plant scene configuration: directional sources are required');
  }
  if (scene.water !== undefined && (!Number.isFinite(scene.water) || scene.water < 0 || scene.water > 1)) {
    throw new Error('Invalid scene water');
  }
  if (scene.temperatureC !== undefined && !Number.isFinite(scene.temperatureC)) {
    throw new Error('Invalid scene temperature');
  }
  if (scene.wood) {
    if (!Number.isFinite(scene.wood.leafSurfaceToWoodCrossSectionRatio) || scene.wood.leafSurfaceToWoodCrossSectionRatio <= 0) {
      throw new Error('Invalid leaf-surface-to-wood ratio');
    }
    if (!Number.isFinite(scene.wood.maxRadiusIncrementMm) || scene.wood.maxRadiusIncrementMm < 0) {
      throw new Error('Invalid maximum radius increment');
    }
  }
  return scene;
}

function sceneSurfaces(scene: PlantSceneConfiguration) {
  return [...(scene.obstacles ?? [])];
}

function lightSummary(samples: readonly number[], field: ReturnType<typeof buildLightField>, boundary: number): PlantSceneLightSummary {
  if (!samples.length) {
    return { samples: 0, min: 0, max: 0, mean: 0, boundary, surfaceCount: field.surfaceIds.length, sourceCount: field.sourceCount };
  }
  const min = Math.min(...samples), max = Math.max(...samples);
  const mean = samples.reduce((total, value) => total + value, 0) / samples.length;
  return { samples: samples.length, min, max, mean, boundary, surfaceCount: field.surfaceIds.length, sourceCount: field.sourceCount };
}

export function advancePlantInScene(
  plant: PlantModel,
  steps: number,
  scene: PlantSceneConfiguration | PlantSceneProvider,
): PlantSceneResult {
  if (!Number.isSafeInteger(steps) || steps < 0 || steps > 1000) throw new Error('Advance requires 0–1000 whole model days');
  if (typeof scene !== 'function') assertScene(scene);
  const initial = advancePlantModel(plant, 0);
  if (steps === 0) return { plant: initial, diagnostics: [] };
  const provider = typeof scene === 'function' ? scene : () => scene;
  let current = initial;
  const diagnostics: PlantSceneStepDiagnostic[] = [];
  for (let step = 0; step < steps && current.status === 'running'; step += 1) {
    if (current.day >= current.limits.maxDays) {
      current = advancePlantModel(current, 1);
      break;
    }
    const day = current.day + 1;
    const configuration = assertScene(provider(day));
    const startGeometry = modelGeometry(current);
    const field = buildLightField({
      sources: configuration.sources,
      boundary: configuration.boundary,
      surfaces: [...modelGeometrySurfaces(startGeometry), ...sceneSurfaces(configuration)],
    });
    const samples: number[] = [];
    const environment: EnvironmentProvider = (query) => {
      const light = field.sample({ position: query.position });
      samples.push(light);
      return {
        light,
        water: configuration.water ?? 1,
        temperatureC: configuration.temperatureC ?? current.definition.optimumTemperature,
      };
    };
    const next = advancePlantModel(current, 1, environment);
    if (next.day === current.day) {
      current = next;
      break;
    }
    const woodOptions = configuration.wood;
    if (woodOptions) {
      const nextGeometry = modelGeometry(next);
      const support = measureWoodSupport(next, nextGeometry);
      current = applyWoodThickening(next, nextGeometry, woodOptions);
      diagnostics.push({
        day: next.day,
        light: lightSummary(samples, field, configuration.boundary ?? 1),
        leafSurfaceMm2: support.totalLeafSurfaceMm2,
        supportedLeafSurfaceMm2: support.nodes.reduce((maximum, metric) => Math.max(maximum, metric.supportedLeafSurfaceMm2), 0),
      });
    } else {
      current = next;
      diagnostics.push({ day: next.day, light: lightSummary(samples, field, configuration.boundary ?? 1) });
    }
  }
  return { plant: current, diagnostics };
}
