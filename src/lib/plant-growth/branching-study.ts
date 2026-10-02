import type { PlantDefinition, PlantModel } from '@plant-genesis/core';
import { youngJuniperDefinition } from '@plant-genesis/core/juvenile-species';
import { secondExtensionJuniperDefinition } from './framework-study.ts';
import { iterateStudySpecimen, studyAges, studySeeds, type StudyFrame, type StudySettings } from './juvenile-study.ts';

export type QuotaPolicy = 'enforced' | 'bypassed';
export type BranchingVariant = QuotaPolicy | 'second-extension';
export type BranchingExperiment = 'quota' | 'hierarchy';
export const experimentVariants: Record<BranchingExperiment, BranchingVariant[]> = { quota: ['enforced', 'bypassed'], hierarchy: ['enforced', 'second-extension'] };
export const quotaPolicies: QuotaPolicy[] = ['enforced', 'bypassed'];
export const branchingConditions: StudySettings = {
  environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: true,
  resource: { sourceRate: 0.2, initialReserve: 100 },
};
export type BranchingStudyMessage = { policy: BranchingVariant; seed: number; frames: StudyFrame[]; settings: StudySettings; elapsedMs?: number; error?: string };

type ComparisonProgram = { policy: BranchingVariant; definition: PlantDefinition; settings: StudySettings };

function* iterateComparisons(programs: ComparisonProgram[], ages: readonly number[], seeds: readonly number[]): Generator<BranchingStudyMessage> {
  const runs = seeds.flatMap(seed => programs.map(program => ({
    ...program, seed, iterator: iterateStudySpecimen(program.definition, seed, program.settings, ages), frames: [] as StudyFrame[],
  })));
  for (const age of ages) for (const run of runs) {
    const next = run.iterator.next();
    if (next.done || next.value.requestedDay !== age) throw new Error('Branch comparison frame sequence ended unexpectedly');
    run.frames.push(next.value);
    yield { policy: run.policy, seed: run.seed, frames: [...run.frames], settings: run.settings };
  }
}

export function* iterateBranchingStudy(definition: PlantDefinition, ages = studyAges, seeds = studySeeds) {
  yield* iterateComparisons(quotaPolicies.map(policy => ({ policy, definition, settings: { ...branchingConditions, budExperiment: policy } })), ages, seeds);
}

export function* iterateFrameworkStudy(ages = studyAges, seeds = studySeeds) {
  yield* iterateComparisons([
    { policy: 'enforced', definition: youngJuniperDefinition, settings: { ...branchingConditions, budExperiment: 'enforced' } },
    { policy: 'second-extension', definition: secondExtensionJuniperDefinition, settings: { ...branchingConditions, budExperiment: 'enforced' } },
  ], ages, seeds);
}

function axisOrders(plant: PlantModel) {
  const orders = new Map<string, number>();
  const axes = new Map(plant.axes.map(axis => [axis.id, axis]));
  const order = (id: string): number => {
    const known = orders.get(id);
    if (known !== undefined) return known;
    const axis = axes.get(id)!;
    const value = axis.parentAxisId === null ? 0 : 1 + order(axis.parentAxisId);
    orders.set(id, value);
    return value;
  };
  for (const axis of plant.axes) order(axis.id);
  return orders;
}

export function measureBranchOrders(plant: PlantModel) {
  const orders = axisOrders(plant);
  const groups = new Map<number, { order: number; axes: number; meanLengthMm: number; meanBaseDiameterMm: number }>();
  for (const axis of plant.axes) {
    const order = orders.get(axis.id)!;
    const group = groups.get(order) ?? { order, axes: 0, meanLengthMm: 0, meanBaseDiameterMm: 0 };
    group.axes++;
    group.meanLengthMm += axis.nodes.reduce((length, node) => length + node.targetLength * node.stemFraction, 0);
    group.meanBaseDiameterMm += axis.nodes[0].radius * 2;
    groups.set(order, group);
  }
  return [...groups.values()].sort((a, b) => a.order - b.order).map(group => ({
    ...group, meanLengthMm: group.meanLengthMm / group.axes, meanBaseDiameterMm: group.meanBaseDiameterMm / group.axes,
  }));
}

export function measureBranching(plant: PlantModel) {
  const orders = axisOrders(plant);
  const root = plant.axes.find(axis => axis.parentAxisId === null)!;
  const rootBranchIndices = plant.axes.filter(axis => axis.parentAxisId === root.id).map(axis => axis.parentNode!);
  const firstRootBranchNodeIndex = rootBranchIndices.length ? Math.min(...rootBranchIndices) : null;
  const firstRootBranchHeightMm = firstRootBranchNodeIndex === null ? null : root.nodes[firstRootBranchNodeIndex].end.z - root.nodes[0].start.z;
  return {
    axes: plant.axes.length,
    nodes: plant.axes.reduce((sum, axis) => sum + axis.nodes.length, 0),
    maxOrder: Math.max(...orders.values()),
    totalLengthMm: plant.axes.reduce((sum, axis) => sum + axis.nodes.reduce((length, node) => length + node.targetLength * node.stemFraction, 0), 0),
    liveFoliageAxes: plant.axes.filter(axis => axis.nodes.some(node => node.leafState !== 'shed' && node.leafFraction > 0)).length,
    axesWithRecentNodes: plant.axes.filter(axis => axis.nodes.some(node => node.bornDay > plant.day - 30)).length,
    firstRootBranchNodeIndex,
    firstRootBranchHeightMm,
    quotaBlockedBuds: plant.buds.filter(bud => bud.reason === 'unit-branch-allocation').length,
  };
}
