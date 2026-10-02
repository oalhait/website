import { advancePlantModel, createPlantModel, type PlantDefinition, type PlantModel } from '@plant-genesis/core';
import { modelGeometry } from '@plant-genesis/core/geometry';
import { advancePlantInScene, type PlantSceneConfiguration, type PlantSceneStepDiagnostic } from '@plant-genesis/core/scene';
import { applyWoodThickening } from '@plant-genesis/core/wood';
import { buildLightField, modelGeometrySurfaces } from '@plant-genesis/core/environment';
import { measureLeafLight, type LeafLightMetrics } from '@plant-genesis/core/leaf-light';

export type StudySettings = {
  environment: 'uniform' | 'sky' | 'wall';
  light: number;
  water: number;
  temperatureC: number;
  wood: boolean;
};
export type StudyFrame = { requestedDay: number; plant: PlantModel; leafLight: LeafLightMetrics; diagnostic?: PlantSceneStepDiagnostic };
export const studyAges = [0, 30, 75, 150, 300];
export const studySeeds = [1, 2, 3, 4, 5, 6, 7, 8];
const woodOptions = { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 };

export function studyScene(settings: StudySettings): PlantSceneConfiguration {
  return {
    sources: [
      { direction: { x: 1, y: 0, z: 1 }, weight: 3 },
      { direction: { x: 0, y: 0, z: 1 }, weight: 1 },
      ...Array.from({ length: 8 }, (_, i) => ({
        direction: { x: Math.cos(i * Math.PI / 4), y: Math.sin(i * Math.PI / 4), z: 0.6 }, weight: 0.5,
      })),
    ],
    boundary: settings.light,
    water: settings.water,
    temperatureC: settings.temperatureC,
    obstacles: settings.environment === 'wall' ? [{
      id: 'wall', opacity: 1, faces: [[
        { x: 30, y: -2000, z: 0 }, { x: 30, y: 2000, z: 0 },
        { x: 30, y: 2000, z: 2000 }, { x: 30, y: -2000, z: 2000 },
      ]],
    }] : [],
    ...(settings.wood ? { wood: woodOptions } : {}),
  };
}

export function growStudySpecimen(definition: PlantDefinition, seed: number, settings: StudySettings, ages: readonly number[] = studyAges): StudyFrame[] {
  if (ages.some((day, i) => !Number.isSafeInteger(day) || day < 0 || day > 1000 || (i > 0 && day <= ages[i - 1]))) throw new Error('Study ages must be increasing whole model days in 0–1000');
  if (!['uniform', 'sky', 'wall'].includes(settings.environment)) throw new Error('Unknown study environment');
  let plant = createPlantModel(definition, seed);
  let diagnostic: PlantSceneStepDiagnostic | undefined;
  const scene = studyScene(settings);
  return ages.map(requestedDay => {
    while (plant.day < requestedDay && plant.status === 'running') {
      if (settings.environment === 'uniform') {
        plant = advancePlantModel(plant, 1, () => ({ light: settings.light, water: settings.water, temperatureC: settings.temperatureC }));
        if (settings.wood) plant = applyWoodThickening(plant, modelGeometry(plant), woodOptions);
        diagnostic = { day: plant.day, light: { samples: 0, min: settings.light, max: settings.light, mean: settings.light, boundary: settings.light, surfaceCount: 0, sourceCount: 0 } };
      } else {
        const result = advancePlantInScene(plant, 1, scene);
        plant = result.plant;
        diagnostic = result.diagnostics.at(-1) ?? diagnostic;
      }
    }
    const geometry = modelGeometry(plant);
    const field = settings.environment === 'uniform' ? { sample: () => settings.light } : buildLightField({
      sources: scene.sources, boundary: scene.boundary,
      surfaces: [...modelGeometrySurfaces(geometry), ...(scene.obstacles ?? [])],
    });
    return { requestedDay, plant, diagnostic, leafLight: measureLeafLight(geometry, field) };
  });
}
