import { advancePlantModel, createPlantModel, setMeristemFoliagePhase, type ModelLimits, type PlantDefinition, type PlantModel } from '@plant-genesis/core';
import { modelGeometry } from '@plant-genesis/core/geometry';
import { advancePlantInScene, type PlantSceneConfiguration, type PlantSceneStepDiagnostic } from '@plant-genesis/core/scene';
import { applyWoodThickening } from '@plant-genesis/core/wood';
import { buildLightField, modelGeometrySurfaces } from '@plant-genesis/core/environment';
import { measureLeafLight, type LeafLightMetrics } from '@plant-genesis/core/leaf-light';
import { advancePlantModelWithResources, createResourceState, type ResourceCoefficients, type ResourceGrowthOptions, type ResourceHistory, type ResourceState } from '@plant-genesis/core/resource';
import { advanceResourcePlantInScene } from '@plant-genesis/core/resource-scene';
import { applyStudyFoliageExperiment, studyLocalFoliageTransitionCommand, type StudyFoliageExperiment } from './foliage-study.ts';

export type StudySettings = {
  environment: 'uniform' | 'sky' | 'wall';
  light: number;
  water: number;
  temperatureC: number;
  wood: boolean;
  modelLimits?: ModelLimits;
  budExperiment?: 'enforced' | 'bypassed';
  budFormation?: { probability: number };
  resource?: { sourceRate: number; initialReserve: number };
  foliageExperiment?: StudyFoliageExperiment;
};
export type StudyFrame = { requestedDay: number; plant: PlantModel; leafLight: LeafLightMetrics; diagnostic?: PlantSceneStepDiagnostic; resource?: ResourceState; resourceDiagnostic?: ResourceHistory };
export type StudyRunConfiguration = { seeds: readonly number[]; ages: readonly number[] };
export const studyAges = [0, 30, 75, 150, 300];
export const studySeeds = [1, 2, 3, 4, 5, 6, 7, 8];
const woodOptions = { leafSurfaceToWoodCrossSectionRatio: 600, maxRadiusIncrementMm: 0.01 };

export function resolveStudyRunConfiguration(configuration?: StudyRunConfiguration): StudyRunConfiguration {
  const run = configuration ?? { seeds: studySeeds, ages: studyAges };
  if (!Array.isArray(run.seeds) || run.seeds.length === 0 || run.seeds.some(seed => !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)) throw new Error('Study seeds must be nonempty uint32 integers');
  if (!Array.isArray(run.ages) || run.ages.length === 0 || run.ages.some((day, i) => !Number.isSafeInteger(day) || day < 0 || day > 1000 || (i > 0 && day <= run.ages[i - 1]))) throw new Error('Study ages must be increasing whole model days in 0–1000');
  return run;
}

export function studyResourceCoefficients(settings: NonNullable<StudySettings['resource']>): ResourceCoefficients {
  return {
    leafAssimilationUPerMm2Day: settings.sourceRate,
    leafMaintenanceUPerMm2Day: 0.005, woodMaintenanceUPerMm3Day: 0.001, budMaintenanceUPerBudDay: 0.001,
    stemConstructionUPerMm3: 1, leafConstructionUPerMm2: 1, primordiumConstructionU: 0.1,
    budConstructionU: 0.1, childReserveU: 0, transportConductancePerDay: 0.25,
    storageReleaseUPerDay: 0.1, storageCapacityU: 10, protectedMobileU: 10,
  };
}

export function studyResourceOptions(settings: StudySettings): ResourceGrowthOptions {
  return {
    ...(settings.wood ? { wood: woodOptions } : {}),
    ...(settings.budExperiment ? { budExperiment: { unitQuota: settings.budExperiment } } : {}),
  };
}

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
    ...(settings.wood && !settings.resource ? { wood: woodOptions } : {}),
  };
}

export function* iterateStudySpecimen(definition: PlantDefinition, seed: number, settings: StudySettings, ages: readonly number[] = studyAges): Generator<StudyFrame> {
  resolveStudyRunConfiguration({ seeds: [seed], ages });
  if (!['uniform', 'sky', 'wall'].includes(settings.environment)) throw new Error('Unknown study environment');
  if (settings.budExperiment && !settings.resource) throw new Error('Bud experiments require the resource mode');
  const program = settings.foliageExperiment
    ? applyStudyFoliageExperiment(definition, settings.foliageExperiment)
    : settings.budFormation ? structuredClone(definition) : definition;
  if (settings.budFormation) for (const shoot of Object.values(program.shoots)) {
    shoot.buds.competence = { mode: 'at-birth', probability: settings.budFormation.probability };
  }
  const transition = settings.foliageExperiment === 'local-transition' ? studyLocalFoliageTransitionCommand() : undefined;
  let transitionApplied = false;
  let plant = createPlantModel(program, seed, settings.modelLimits);
  let resource = settings.resource ? createResourceState(plant, { mobileU: settings.resource.initialReserve, storageU: 0 }) : undefined;
  let resourceDiagnostic: ResourceHistory | undefined;
  const coefficients = settings.resource ? studyResourceCoefficients(settings.resource) : undefined;
  const growthOptions = studyResourceOptions(settings);
  let diagnostic: PlantSceneStepDiagnostic | undefined;
  const scene = studyScene(settings);
  for (const requestedDay of ages) {
    while (plant.day < requestedDay && plant.status === 'running') {
      if (!transitionApplied && transition && plant.day === 75) {
        plant = setMeristemFoliagePhase(plant, transition);
        transitionApplied = true;
      }
      if (resource && coefficients) {
        const result = settings.environment === 'uniform'
          ? advancePlantModelWithResources(plant, 1, (current, day) => ({
            day, dtDays: 1, leaves: measureLeafLight(modelGeometry(current), { sample: () => settings.light }).leaves,
            buds: current.buds.filter(bud => bud.state !== 'dead').map(bud => ({ budId: bud.id, axisId: bud.axisId, light: settings.light })),
            waterFactor: settings.water,
            temperatureFactor: Math.max(0, 1 - Math.abs(settings.temperatureC - definition.optimumTemperature) / definition.temperatureRange),
          }), coefficients, resource, growthOptions)
          : advanceResourcePlantInScene({ plant, resource }, 1, scene, coefficients, growthOptions);
        plant = result.plant; resource = result.resource;
        resourceDiagnostic = result.diagnostics.at(-1) ?? resourceDiagnostic;
      } else if (settings.environment === 'uniform') {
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
    yield { requestedDay, plant, diagnostic, resource, resourceDiagnostic, leafLight: measureLeafLight(geometry, field) };
  }
}

export function growStudySpecimen(definition: PlantDefinition, seed: number, settings: StudySettings, ages: readonly number[] = studyAges): StudyFrame[] {
  return [...iterateStudySpecimen(definition, seed, settings, ages)];
}

export function createStudyExport(frame: StudyFrame, settings: StudySettings) {
  if (Boolean(settings.resource) !== Boolean(frame.resource)) throw new Error('Study frame does not match the resource mode');
  return {
    format: 'plant-study-v1', settings,
    scene: settings.environment === 'uniform' ? null : studyScene(settings),
    plant: frame.plant,
    ...(frame.resource && settings.resource ? { resource: frame.resource, coefficients: studyResourceCoefficients(settings.resource), growthOptions: studyResourceOptions(settings) } : {}),
  };
}
