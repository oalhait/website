export type Vec3 = Readonly<{ x: number; y: number; z: number }>;

export { modelLimits, createPlantModel, nodeLeafSites, advancePlantModel } from './development.js';
export type { ShootDefinition, PlantDefinition, ModelEnvironment, EnvironmentProvider, ModelLimits, ModelNode, ModelAxis, ModelBud, ModelEvent, PlantModel } from './development.js';
export * from './species.js';
export * from './geometry.js';
export * from './environment.js';
export * from './wood.js';
export * from './scene.js';
export * from './juvenile-species.js';
export * from './leaf-light.js';
export { createResourceState, advancePlantModelWithResources } from './resource.js';
export type { LeafSourceSample, BudSignal, ResourceDayInput, AxisResource, ResourceState, ResourceCoefficients, ResourceGrowthOptions, ResourceLedgerEntry, ResourceTransfer, ResourceHistory, ResourceAdvanceResult, ResourceInputProvider } from './resource.js';
export * from './resource-scene.js';
export { nodeFoliage, setMeristemFoliagePhase } from './foliage.js';
export type { BirthFoliage, FoliageDevelopment, FoliagePhaseDefinition, FoliageProvenance, MeristemTarget, FoliagePhaseCommand, FoliageTransition } from './foliage.js';
