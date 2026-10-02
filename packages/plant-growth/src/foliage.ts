import type { ModelNode, PlantDefinition, PlantModel, ShootDefinition } from './development.js';

type LeafDefinition = ShootDefinition['leaf'];
export type FoliagePhaseDefinition = { leafByShoot: Record<string, Partial<Pick<LeafDefinition, 'length' | 'width' | 'form' | 'petiole' | 'lifespan'>>> };
export type FoliageDevelopment = {
  initialPhaseId: string;
  phases: Record<string, FoliagePhaseDefinition>;
  childInheritance: 'bud-at-formation';
};
export type BirthFoliage = Readonly<Pick<LeafDefinition, 'form' | 'slots' | 'leaflets' | 'width' | 'petiole' | 'lifespan'> & { phaseId: string; expansionRate: number }>;
export type FoliageProvenance = { kind: 'manual-hypothesis' } | { kind: 'observation'; reference: string };
export type MeristemTarget = { kind: 'apex'; axisId: string } | { kind: 'bud'; budId: string };
export type FoliagePhaseCommand = { target: MeristemTarget; phaseId: string; provenance: FoliageProvenance };
export type FoliageTransition = { target: MeristemTarget; previousPhaseId: string | null; phaseId: string; provenance: FoliageProvenance };

function record(value: unknown, keys?: string[]): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || (keys && Object.keys(value).some(key => !keys.includes(key)))) throw new Error('Invalid foliage configuration');
}
const identifier = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

export function validateFoliageDevelopment(definition: PlantDefinition) {
  const config = definition.foliageDevelopment;
  if (config === undefined) return;
  record(config, ['initialPhaseId', 'phases', 'childInheritance']);
  record(config.phases);
  if (!identifier(config.initialPhaseId) || !Object.hasOwn(config.phases, config.initialPhaseId) || config.childInheritance !== 'bud-at-formation') throw new Error('Invalid foliage development');
  for (const [id, phase] of Object.entries(config.phases)) {
    if (!identifier(id)) throw new Error('Invalid foliage phase ID');
    record(phase, ['leafByShoot']); record(phase.leafByShoot);
    for (const [shoot, leaf] of Object.entries(phase.leafByShoot)) {
      if (!Object.hasOwn(definition.shoots, shoot)) throw new Error('Unknown foliage shoot');
      record(leaf, ['length', 'width', 'form', 'petiole', 'lifespan']);
      for (const [key, value] of Object.entries(leaf)) {
        if (key === 'length') {
          if (!Array.isArray(value) || value.length !== 2 || Array.from(value).some(v => !Number.isFinite(v) || v <= 0) || value[0] > value[1]) throw new Error('Invalid foliage length');
        } else if (key === 'form') {
          if (!['scale', 'awl', 'broad'].includes(value as string)) throw new Error('Invalid foliage form');
        } else if (typeof value !== 'number' || !Number.isFinite(value) || (key === 'petiole' ? value < 0 : value <= 0)) throw new Error('Invalid foliage parameter');
      }
    }
  }
}

export function foliageAtBirth(plant: PlantModel, type: string, phaseId: string | undefined) {
  const shoot = plant.definition.shoots[type];
  if (phaseId === undefined) return { leaf: shoot.leaf };
  const phases = plant.definition.foliageDevelopment?.phases;
  if (!phases || !Object.hasOwn(phases, phaseId)) throw new Error('Unknown foliage phase');
  const leaf = { ...shoot.leaf, ...phases[phaseId].leafByShoot[type] };
  const { form, slots, leaflets, width, petiole, lifespan } = leaf;
  const birthFoliage: BirthFoliage = { phaseId, form, slots, leaflets, width, petiole, lifespan, expansionRate: shoot.leafRate };
  return { leaf, birthFoliage };
}

export function nodeFoliage(plant: PlantModel, node: ModelNode) {
  return node.birthFoliage ?? { ...plant.definition.shoots[node.type].leaf, expansionRate: plant.definition.shoots[node.type].leafRate };
}

export function setMeristemFoliagePhase(plant: PlantModel, command: FoliagePhaseCommand): PlantModel {
  record(command, ['target', 'phaseId', 'provenance']);
  const config = plant.definition.foliageDevelopment;
  if (!config || !identifier(command.phaseId) || !Object.hasOwn(config.phases, command.phaseId)) throw new Error('Unknown foliage phase');
  record(command.target, ['kind', command.target?.kind === 'apex' ? 'axisId' : 'budId']);
  record(command.provenance, command.provenance?.kind === 'observation' ? ['kind', 'reference'] : ['kind']);
  if (command.provenance.kind !== 'manual-hypothesis' && (command.provenance.kind !== 'observation' || !identifier(command.provenance.reference))) throw new Error('Invalid foliage provenance');
  let target;
  let axisId: string;
  if (command.target.kind === 'apex') {
    const targetId = command.target.axisId;
    const axis = plant.axes.find(axis => axis.id === targetId);
    if (!axis || axis.state === 'finished') throw new Error('Foliage transition requires a live apex');
    target = axis; axisId = axis.id;
  } else if (command.target.kind === 'bud') {
    const budId = command.target.budId;
    const bud = plant.buds.find(bud => bud.id === budId);
    if (!bud || bud.state === 'dead' || bud.state === 'released') throw new Error('Foliage transition requires an unreleased live bud');
    target = bud; axisId = bud.axisId;
  } else throw new Error('Invalid foliage target');
  const result = structuredClone(plant);
  if (target.foliagePhaseId === command.phaseId) return result;
  const changed = command.target.kind === 'apex' ? result.axes.find(a => a.id === target.id)! : result.buds.find(b => b.id === target.id)!;
  changed.foliagePhaseId = command.phaseId;
  result.events.push({ day: plant.day, axisId, organId: target.id, reason: 'foliage-phase-changed', foliageTransition: {
    target: structuredClone(command.target), previousPhaseId: target.foliagePhaseId ?? null, phaseId: command.phaseId, provenance: structuredClone(command.provenance),
  } });
  return result;
}
