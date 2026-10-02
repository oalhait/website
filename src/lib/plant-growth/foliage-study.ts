import { youngJuniperDefinition, type FoliageDevelopment, type PlantDefinition } from '@plant-genesis/core';

export type StudyFoliageExperiment = 'seedling-held' | 'local-transition';

const seedlingLength: [number, number] = [5, 10];

function comparableDefinition(definition: PlantDefinition) {
  const clone = structuredClone(definition);
  delete clone.foliageDevelopment;
  return JSON.stringify(clone);
}

function requireYoungJuniper(definition: PlantDefinition) {
  if (definition.foliageDevelopment !== undefined || comparableDefinition(definition) !== comparableDefinition(youngJuniperDefinition)) {
    throw new Error('Foliage experiments require the phase-free youngJuniperDefinition');
  }
}

export function studyFoliagePhaseCatalog(definition: PlantDefinition): FoliageDevelopment {
  requireYoungJuniper(definition);
  const leafByShoot = Object.fromEntries(Object.keys(definition.shoots).map(type => [type, { form: 'awl' as const, length: [...seedlingLength] as [number, number], width: 0.08 }]));
  return {
    initialPhaseId: 'seedling',
    phases: {
      seedling: { leafByShoot },
      'shoot-form': { leafByShoot: {} },
    },
    childInheritance: 'bud-at-formation',
  };
}

export function applyStudyFoliageExperiment(definition: PlantDefinition, experiment: StudyFoliageExperiment): PlantDefinition {
  if (experiment !== 'seedling-held' && experiment !== 'local-transition') throw new Error('Unknown foliage experiment');
  const program = structuredClone(definition);
  program.foliageDevelopment = studyFoliagePhaseCatalog(definition);
  return program;
}

export function studyLocalFoliageTransitionCommand() {
  return {
    target: { kind: 'apex' as const, axisId: 'axis-0' },
    phaseId: 'shoot-form',
    provenance: { kind: 'manual-hypothesis' as const },
  };
}
