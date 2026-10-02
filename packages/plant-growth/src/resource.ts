import {
  attachGeometry,
  commitAxis,
  commitNode,
  nodeLeafSites,
  previewAxis,
  previewNode,
  samplePlantRange,
  modelLimits,
  type ModelAxis,
  type ModelBud,
  type ModelNode,
  type PlantModel,
} from './development.js';
import type { ModelEnvironment, Vec3 } from './index.js';
import { add, cross, mul, unit } from './geometry-utils.js';
import { modelGeometry } from './geometry.js';
import { measureWoodSupport, type WoodThickeningOptions } from './wood.js';

export type LeafSourceSample = {
  leafId: string;
  axisId: string;
  areaMm2: number;
  interceptedAreaMm2: number;
};
export type BudSignal = { budId: string; axisId: string; light: number };
export type ResourceDayInput = {
  day: number;
  dtDays: number;
  leaves: readonly LeafSourceSample[];
  buds: readonly BudSignal[];
  waterFactor?: number;
  temperatureFactor?: number;
};
export type AxisResource = { mobileU: number; storageU: number };
export type ResourceState = {
  version: 1;
  day: number;
  axes: Record<string, AxisResource>;
};
export type ResourceCoefficients = {
  leafAssimilationUPerMm2Day: number;
  leafMaintenanceUPerMm2Day: number;
  woodMaintenanceUPerMm3Day: number;
  budMaintenanceUPerBudDay: number;
  stemConstructionUPerMm3: number;
  leafConstructionUPerMm2: number;
  primordiumConstructionU: number;
  budConstructionU: number;
  childReserveU: number;
  transportConductancePerDay: number;
  storageReleaseUPerDay: number;
  storageCapacityU: number;
  protectedMobileU?: number;
};
export type ResourceLedgerEntry = {
  axisId: string;
  openingMobile: number;
  openingStorage: number;
  assimilation: number;
  storageRelease: number;
  maintenance: number;
  maintenanceDeficit: number;
  construction: number;
  storageDeposit: number;
  transferIn: number;
  transferOut: number;
  continuousDemand: number;
  continuousRealization: number;
  nodeBirths: number;
  budBirths: number;
  woodVolumeDemandMm3?: number;
  woodVolumeRealizedMm3?: number;
  closingMobile: number;
  closingStorage: number;
};
export type ResourceTransfer = {
  fromAxisId: string;
  toAxisId: string;
  amountU: number;
  reason: 'transport' | 'child-birth';
};
export type ResourceHistory = {
  day: number;
  input: ResourceDayInput;
  entries: ResourceLedgerEntry[];
  transfers: ResourceTransfer[];
};
export type ResourceAdvanceResult = { plant: PlantModel; resource: ResourceState; diagnostics: ResourceHistory[] };
export type ResourceInputProvider = (plant: PlantModel, day: number) => ResourceDayInput;
export type ResourceGrowthOptions = {
  wood?: WoodThickeningOptions;
  budExperiment?: { unitQuota: 'enforced' | 'bypassed' };
};

const EPSILON = 1e-12;

function finite(value: number, label: string) {
  if (!Number.isFinite(value)) throw new Error(`Invalid ${label}`);
}
function nonnegative(value: number, label: string) {
  finite(value, label);
  if (value < 0) throw new Error(`Invalid ${label}`);
}
function factor(value: number, label: string) {
  finite(value, label);
  if (value < 0 || value > 1) throw new Error(`Invalid ${label}`);
}
function validateResourceGrowthOptions(options?: ResourceGrowthOptions) {
  if (options === undefined) return options;
  if (!options || typeof options !== 'object' || Array.isArray(options) || Object.keys(options).some(key => key !== 'wood' && key !== 'budExperiment')) throw new Error('Invalid resource growth options');
  if (options.budExperiment !== undefined) {
    const experiment = options.budExperiment;
    if (!experiment || typeof experiment !== 'object' || Array.isArray(experiment) || Object.keys(experiment).some(key => key !== 'unitQuota') || (experiment.unitQuota !== 'enforced' && experiment.unitQuota !== 'bypassed')) throw new Error('Invalid resource bud experiment options');
  }
  if (options.wood === undefined) return options;
  const wood = options.wood;
  if (!wood || typeof wood !== 'object' || Array.isArray(wood) || Object.keys(wood).some(key => key !== 'leafSurfaceToWoodCrossSectionRatio' && key !== 'maxRadiusIncrementMm')) throw new Error('Invalid resource wood options');
  finite(wood.leafSurfaceToWoodCrossSectionRatio, 'resource wood leaf-surface-to-wood ratio');
  if (wood.leafSurfaceToWoodCrossSectionRatio <= 0) throw new Error('Invalid resource wood leaf-surface-to-wood ratio');
  finite(wood.maxRadiusIncrementMm, 'resource wood maximum radius increment');
  if (wood.maxRadiusIncrementMm < 0) throw new Error('Invalid resource wood maximum radius increment');
  return options;
}
function copyPool(value: AxisResource): AxisResource {
  return { mobileU: value.mobileU, storageU: value.storageU };
}
function axisMap(plant: PlantModel) {
  return new Map(plant.axes.map(axis => [axis.id, axis]));
}
function expectedLeafIds(plant: PlantModel) {
  return new Set(plant.axes.flatMap(axis => axis.nodes.flatMap(node => {
    const shoot = plant.definition.shoots[node.type];
    return node.leafState === 'shed' ? [] : Array.from({ length: shoot.leaf.slots * shoot.leaf.leaflets }, (_, i) => `leaf:${node.id}:${Math.floor(i / shoot.leaf.leaflets)}:${i % shoot.leaf.leaflets}`);
  })));
}
function expectedBudIds(plant: PlantModel) {
  return new Set(plant.buds.filter(bud => bud.state !== 'dead').map(bud => bud.id));
}
function geometryAreas(plant: PlantModel) {
  const leaves = new Map<string, { area: number; axisId: string }>();
  const nodes = new Map<string, { area: number; fraction: number }>();
  for (const leaf of modelGeometry(plant).leaves) {
    let area = 0;
    for (const face of leaf.faces) for (let index = 1; index < face.length - 1; index += 1) area += triangleArea(face[0], face[index], face[index + 1]);
    leaves.set(leaf.id, { area, axisId: leaf.axisId });
    const node = nodes.get(leaf.nodeId) ?? { area: 0, fraction: leaf.fraction };
    node.area += area; node.fraction = leaf.fraction; nodes.set(leaf.nodeId, node);
  }
  return { leaves, nodes };
}

export function validateResourceCoefficients(coefficients: ResourceCoefficients) {
  if (!coefficients || typeof coefficients !== 'object') throw new Error('Resource coefficients are required');
  const required: (keyof ResourceCoefficients)[] = [
    'leafAssimilationUPerMm2Day', 'leafMaintenanceUPerMm2Day', 'woodMaintenanceUPerMm3Day',
    'budMaintenanceUPerBudDay', 'stemConstructionUPerMm3', 'leafConstructionUPerMm2',
    'primordiumConstructionU', 'budConstructionU', 'childReserveU', 'transportConductancePerDay',
    'storageReleaseUPerDay', 'storageCapacityU',
  ];
  for (const key of required) nonnegative(coefficients[key] as number, `coefficient ${key}`);
  if (coefficients.protectedMobileU !== undefined) nonnegative(coefficients.protectedMobileU, 'coefficient protectedMobileU');
  return coefficients;
}

export function validateResourceState(plant: PlantModel, resource: ResourceState) {
  if (!resource || resource.version !== 1 || !Number.isSafeInteger(resource.day) || resource.day !== plant.day || !resource.axes) throw new Error('Invalid resource state');
  const ids = new Set(plant.axes.map(axis => axis.id));
  const stateIds = Object.keys(resource.axes);
  if (stateIds.length !== ids.size || stateIds.some(id => !ids.has(id))) throw new Error('Resource state axes do not match plant axes');
  for (const [id, value] of Object.entries(resource.axes)) {
    if (!value || typeof value !== 'object') throw new Error(`Invalid resource pool for ${id}`);
    nonnegative(value.mobileU, `mobile reserve for ${id}`);
    nonnegative(value.storageU, `storage reserve for ${id}`);
  }
  return resource;
}

export function createResourceState(plant: PlantModel, initial: AxisResource | Record<string, AxisResource> = { mobileU: 0, storageU: 0 }): ResourceState {
  if (!initial || typeof initial !== 'object' || Array.isArray(initial)) throw new Error('Invalid initial resource pool');
  const axes: Record<string, AxisResource> = {};
  const hasMobile = Object.prototype.hasOwnProperty.call(initial, 'mobileU');
  const hasStorage = Object.prototype.hasOwnProperty.call(initial, 'storageU');
  if (hasMobile || hasStorage) {
    if (!hasMobile || !hasStorage || Object.keys(initial).some(key => key !== 'mobileU' && key !== 'storageU')) throw new Error('Invalid initial resource pool');
    const pool = initial as AxisResource;
    nonnegative(pool.mobileU, 'mobile reserve');
    nonnegative(pool.storageU, 'storage reserve');
    for (const axis of plant.axes) axes[axis.id] = copyPool(pool);
    return { version: 1, day: plant.day, axes };
  }
  const axisIds = new Set(plant.axes.map(axis => axis.id));
  const keys = Object.keys(initial);
  if (keys.length !== axisIds.size || keys.some(id => !axisIds.has(id))) throw new Error('Initial resource axes do not match plant axes');
  for (const axis of plant.axes) {
    const value = (initial as Record<string, AxisResource>)[axis.id];
    if (!value) throw new Error(`Missing initial resource pool for ${axis.id}`);
    nonnegative(value.mobileU, `mobile reserve for ${axis.id}`);
    nonnegative(value.storageU, `storage reserve for ${axis.id}`);
    axes[axis.id] = copyPool(value);
  }
  return { version: 1, day: plant.day, axes };
}

function nodeCount(plant: PlantModel) {
  return plant.axes.reduce((count, axis) => count + axis.nodes.length, 0);
}

function stopAtCapacity(plant: PlantModel, axis = plant.axes[0]) {
  if (plant.status !== 'capacity') {
    plant.events.push({ day: plant.day, axisId: axis.id, organId: axis.id, reason: 'capacity-limit' });
  }
  plant.status = 'capacity';
}

function capacityReached(plant: PlantModel) {
  return plant.status === 'capacity';
}

export function validateResourceDayInput(plant: PlantModel, input: ResourceDayInput) {
  if (!input || !Number.isSafeInteger(input.day) || input.day !== plant.day + 1) throw new Error('Resource input day must be the next model day');
  finite(input.dtDays, 'resource dtDays');
  if (input.dtDays !== 1) throw new Error('Resource dtDays must equal one model day');
  factor(input.waterFactor ?? 1, 'resource waterFactor');
  factor(input.temperatureFactor ?? 1, 'resource temperatureFactor');
  const axes = axisMap(plant), leaves = expectedLeafIds(plant), seenLeaves = new Set<string>();
  const actual = geometryAreas(plant);
  if (!Array.isArray(input.leaves) || !Array.isArray(input.buds)) throw new Error('Resource leaves and buds are required');
  for (const sample of input.leaves) {
    if (!sample || typeof sample.leafId !== 'string' || typeof sample.axisId !== 'string' || !axes.has(sample.axisId)) throw new Error('Unknown resource leaf axis');
    if (!leaves.has(sample.leafId) || seenLeaves.has(sample.leafId)) throw new Error(`Unknown or duplicate resource leaf ${sample.leafId}`);
    seenLeaves.add(sample.leafId);
    nonnegative(sample.areaMm2, `leaf area ${sample.leafId}`);
    nonnegative(sample.interceptedAreaMm2, `leaf interception ${sample.leafId}`);
    const actualLeaf = actual.leaves.get(sample.leafId)!;
    if (actualLeaf.axisId !== sample.axisId) throw new Error(`Leaf axis does not match geometry ${sample.leafId}`);
    const actualArea = actualLeaf.area;
    if (Math.abs(sample.areaMm2 - actualArea) > 1e-8 * Math.max(1, actualArea)) throw new Error(`Leaf area does not match geometry ${sample.leafId}`);
    if (sample.interceptedAreaMm2 > sample.areaMm2 + EPSILON) throw new Error(`Leaf interception exceeds area ${sample.leafId}`);
  }
  if (seenLeaves.size !== leaves.size) throw new Error('Resource input is missing a leaf sample');
  const buds = expectedBudIds(plant), seenBuds = new Set<string>();
  for (const signal of input.buds) {
    const knownBud = plant.buds.find(bud => bud.id === signal?.budId);
    if (!signal || typeof signal.budId !== 'string' || typeof signal.axisId !== 'string' || !axes.has(signal.axisId) || !knownBud || knownBud.axisId !== signal.axisId) throw new Error('Unknown resource bud axis');
    if (!buds.has(signal.budId) || seenBuds.has(signal.budId)) throw new Error(`Unknown or duplicate resource bud ${signal.budId}`);
    seenBuds.add(signal.budId);
    factor(signal.light, `bud light ${signal.budId}`);
  }
  if (seenBuds.size !== buds.size) throw new Error('Resource input is missing a bud signal');
  return input;
}

function triangleArea(a: Vec3, b: Vec3, c: Vec3) {
  const ab = add(b, mul(a, -1)), ac = add(c, mul(a, -1)), normal = cross(ab, ac);
  return Math.hypot(normal.x, normal.y, normal.z) * 0.5;
}
function leafAreaForNode(plant: PlantModel, node: ModelNode, fraction = node.leafFraction) {
  const shoot = plant.definition.shoots[node.type];
  if (node.leafState === 'shed' || fraction <= 0) return 0;
  const scale = fraction;
  let area = 0;
  for (const site of nodeLeafSites(plant, node)) {
    const broad = shoot.leaf.form === 'broad';
    const direction = unit(add(mul(node.direction, broad ? 0.3 : 1), mul(site.radial, broad ? 1 : shoot.leaf.form === 'awl' ? 0.55 : 0.14)));
    const width = unit(cross(node.direction, site.radial));
    const planeNormal = unit(cross(width, direction));
    const length = node.leafLength * scale;
    const stalkEnd = add(site.base, mul(direction, shoot.leaf.petiole * scale));
    for (let leaflet = 0; leaflet < shoot.leaf.leaflets; leaflet++) {
      const angle = leaflet === 0 ? 0 : (leaflet % 2 ? -1 : 1) * Math.PI * 0.3;
      const forward = unit(add(mul(direction, Math.cos(angle)), mul(width, Math.sin(angle))));
      const across = unit(cross(forward, planeNormal));
      const base = leaflet === 0 ? stalkEnd : add(stalkEnd, mul(forward, length * 0.13));
      const l = length * (leaflet === 0 ? 1 : 0.8);
      const point = (x: number, y: number, z: number) => add(base, add(mul(forward, l * x), add(mul(across, l * y), mul(planeNormal, l * z))));
      const shoulder = broad ? 0.42 : 0.28;
      const left = point(shoulder, -shoot.leaf.width / 2, 0.02), right = point(shoulder, shoot.leaf.width / 2, 0.02);
      const ridge = point(broad ? 0.5 : 0.38, 0, broad ? 0.045 : 0.09), tip = point(1, 0, 0);
      const faces = broad
        ? [[base, left, ridge], [base, ridge, right], [left, point(.76, -shoot.leaf.width * .33, 0), ridge], [ridge, point(.76, shoot.leaf.width * .33, 0), right], [point(.76, -shoot.leaf.width * .33, 0), tip, ridge], [ridge, tip, point(.76, shoot.leaf.width * .33, 0)]]
        : [[base, left, ridge], [base, ridge, right], [left, tip, ridge], [ridge, tip, right]];
      for (const [a, b, c] of faces) area += triangleArea(a, b, c);
    }
  }
  return area;
}
function stemVolume(node: ModelNode, fraction = node.stemFraction, radius = node.radius) {
  return Math.PI * radius ** 2 * node.targetLength * fraction;
}
function axisStemVolume(axis: ModelAxis) {
  return axis.nodes.reduce((sum, node) => sum + stemVolume(node), 0);
}
function axisLeafArea(plant: PlantModel, axis: ModelAxis, areas?: Map<string, { area: number; fraction: number }>) {
  return axis.nodes.reduce((sum, node) => {
    const actual = areas?.get(node.id);
    return sum + (actual ? actual.area : leafAreaForNode(plant, node));
  }, 0);
}
function environmentForResource(plant: PlantModel, light: number, water: number, temperature: number): ModelEnvironment {
  return {
    light,
    water,
    temperatureC: plant.definition.optimumTemperature + (temperature - 1) * plant.definition.temperatureRange,
  };
}

type AxisPlan = {
  axis: ModelAxis;
  growth: number;
  oldClock: number;
  continuousDemand: number;
  nodeCandidate: { node: ModelNode; buds: ModelBud[] } | null;
  nodeCost: number;
  stemDeltas: Map<string, number>;
  leafDeltas: Map<string, number>;
  leafBases: Map<string, number>;
  radiusDeltas: Map<string, number>;
  available: number;
};
function nodeConstructionCost(plant: PlantModel, node: ModelNode, coefficients: ResourceCoefficients) {
  return coefficients.primordiumConstructionU
    + coefficients.stemConstructionUPerMm3 * stemVolume(node)
    + coefficients.leafConstructionUPerMm2 * leafAreaForNode(plant, node);
}
function planCost(plant: PlantModel, plan: AxisPlan, coefficients: ResourceCoefficients, realization: number) {
  if (realization <= EPSILON) return 0;
  let cost = 0;
  for (const node of plan.axis.nodes) {
    const stemDelta = plan.stemDeltas.get(node.id)! * realization;
    const radius = node.radius + (plan.radiusDeltas.get(node.id) ?? 0) * realization;
    const basis = plan.leafBases.get(node.id) ?? 0;
    const fraction = node.leafFraction + plan.leafDeltas.get(node.id)! * realization;
    const leafDelta = basis * Math.max(0, fraction ** 2 - node.leafFraction ** 2);
    cost += coefficients.stemConstructionUPerMm3 * (stemVolume(node, node.stemFraction + stemDelta, radius) - stemVolume(node))
      + coefficients.leafConstructionUPerMm2 * Math.max(0, leafDelta);
  }
  return cost;
}
function secondaryWoodVolume(plan: AxisPlan, realization: number) {
  if (realization <= EPSILON) return 0;
  let volume = 0;
  for (const node of plan.axis.nodes) {
    const fraction = node.stemFraction + (plan.stemDeltas.get(node.id) ?? 0) * realization;
    const radius = node.radius + (plan.radiusDeltas.get(node.id) ?? 0) * realization;
    volume += Math.max(0, stemVolume(node, fraction, radius) - stemVolume(node, fraction));
  }
  return volume;
}
function fundedRealization(plant: PlantModel, plan: AxisPlan, coefficients: ResourceCoefficients) {
  if (plan.continuousDemand === 0) return 1;
  if (plan.available <= EPSILON) return 0;
  if (plan.available >= plan.continuousDemand - EPSILON) return 1;
  let low = 0, high = 1;
  for (let i = 0; i < 56; i++) {
    const middle = (low + high) * 0.5;
    if (planCost(plant, plan, coefficients, middle) <= plan.available) low = middle;
    else high = middle;
  }
  return low;
}

function ledgerEntry(axisId: string, pool: AxisResource, woodEnabled = false): ResourceLedgerEntry {
  const entry: ResourceLedgerEntry = {
    axisId, openingMobile: pool.mobileU, openingStorage: pool.storageU, assimilation: 0, storageRelease: 0,
    maintenance: 0, maintenanceDeficit: 0, construction: 0, storageDeposit: 0, transferIn: 0, transferOut: 0,
    continuousDemand: 0, continuousRealization: 0, nodeBirths: 0, budBirths: 0, closingMobile: 0, closingStorage: 0,
  };
  if (woodEnabled) {
    entry.woodVolumeDemandMm3 = 0;
    entry.woodVolumeRealizedMm3 = 0;
  }
  return entry;
}

export function advancePlantModelWithResources(
  previous: PlantModel,
  days: number,
  inputProvider: ResourceInputProvider,
  coefficients: ResourceCoefficients,
  initialResource = createResourceState(previous),
  options?: ResourceGrowthOptions,
): ResourceAdvanceResult {
  validateResourceCoefficients(coefficients);
  validateResourceGrowthOptions(options);
  if (!Number.isSafeInteger(days) || days < 0 || days > modelLimits.maxDays) throw new Error('Resource advance requires 0–1000 whole model days');
  validateResourceState(previous, initialResource);
  const plant = structuredClone(previous);
  const resource: ResourceState = { version: 1, day: initialResource.day, axes: Object.fromEntries(Object.entries(initialResource.axes).map(([id, pool]) => [id, copyPool(pool)])) };
  const diagnostics: ResourceHistory[] = [];
  for (let i = 0; i < days && plant.status === 'running'; i++) {
    if (plant.day >= plant.limits.maxDays) {
      stopAtCapacity(plant);
      break;
    }
    const input = inputProvider(plant, plant.day + 1);
    validateResourceDayInput(plant, input);
    plant.day++;
    const water = input.waterFactor ?? 1, temperature = input.temperatureFactor ?? 1;
    const coefficientsWithProtection = { ...coefficients, protectedMobileU: coefficients.protectedMobileU ?? 0 };
    const woodEnabled = options?.wood !== undefined;
    const entries = new Map(plant.axes.map(axis => [axis.id, ledgerEntry(axis.id, resource.axes[axis.id], woodEnabled)]));
    const pools = new Map(plant.axes.map(axis => [axis.id, copyPool(resource.axes[axis.id])]));
    const areaGeometry = geometryAreas(plant);
    const woodSupport = woodEnabled ? new Map(measureWoodSupport(plant, modelGeometry(plant)).nodes.map(metric => [`${metric.axisId}\0${metric.nodeId}`, metric.supportedLeafSurfaceMm2])) : null;
    const transfers: ResourceTransfer[] = [];
    const transfer = (fromAxisId: string, toAxisId: string, amountU: number, reason: ResourceTransfer['reason']) => {
      const amount = Math.max(0, Math.min(amountU, pools.get(fromAxisId)!.mobileU));
      if (amount <= EPSILON) return 0;
      pools.get(fromAxisId)!.mobileU -= amount;
      pools.get(toAxisId)!.mobileU += amount;
      entries.get(fromAxisId)!.transferOut += amount;
      entries.get(toAxisId)!.transferIn += amount;
      transfers.push({ fromAxisId, toAxisId, amountU: amount, reason });
      return amount;
    };
    for (const sample of input.leaves) {
      const amount = sample.interceptedAreaMm2 * coefficients.leafAssimilationUPerMm2Day * input.dtDays * water * temperature;
      pools.get(sample.axisId)!.mobileU += amount;
      entries.get(sample.axisId)!.assimilation += amount;
    }
    for (const axis of plant.axes) {
      const pool = pools.get(axis.id)!;
      const release = Math.min(pool.storageU, coefficients.storageReleaseUPerDay * input.dtDays);
      pool.storageU -= release; pool.mobileU += release; entries.get(axis.id)!.storageRelease += release;
    }
    const edges = plant.axes.filter(axis => axis.parentAxisId !== null).map(axis => ({ child: axis, parent: plant.axes.find(candidate => candidate.id === axis.parentAxisId)! })).sort((a, b) => `${a.parent.id}:${a.child.id}`.localeCompare(`${b.parent.id}:${b.child.id}`));
    for (const edge of edges) {
      const parentPool = pools.get(edge.parent.id)!, childPool = pools.get(edge.child.id)!;
      const parentConcentration = parentPool.mobileU / Math.max(axisStemVolume(edge.parent), EPSILON);
      const childConcentration = childPool.mobileU / Math.max(axisStemVolume(edge.child), EPSILON);
      const direction = parentConcentration >= childConcentration ? [edge.parent, edge.child] : [edge.child, edge.parent];
      const amount = Math.abs(parentConcentration - childConcentration) * coefficients.transportConductancePerDay * Math.min(axisStemVolume(edge.parent), axisStemVolume(edge.child)) * input.dtDays;
      const donor = direction[0], recipient = direction[1], available = Math.max(0, pools.get(donor.id)!.mobileU - coefficientsWithProtection.protectedMobileU);
      transfer(donor.id, recipient.id, Math.min(amount, available), 'transport');
    }
    for (const axis of plant.axes) {
      const demand = input.dtDays * (coefficients.leafMaintenanceUPerMm2Day * axisLeafArea(plant, axis, areaGeometry.nodes)
        + coefficients.woodMaintenanceUPerMm3Day * axisStemVolume(axis)
        + coefficients.budMaintenanceUPerBudDay * plant.buds.filter(bud => bud.axisId === axis.id && bud.state !== 'dead').length);
      const pool = pools.get(axis.id)!, paid = Math.min(pool.mobileU, demand);
      pool.mobileU -= paid;
      entries.get(axis.id)!.maintenance = paid;
      entries.get(axis.id)!.maintenanceDeficit = demand - paid;
    }
    const oldAxes = [...plant.axes];
    const plans: AxisPlan[] = [];
    for (const axis of oldAxes) {
      if (capacityReached(plant)) break;
      const c = axis.activity * water * temperature, oldClock = axis.clock;
      const stemDeltas = new Map<string, number>(), leafDeltas = new Map<string, number>(), leafBases = new Map<string, number>(), radiusDeltas = new Map<string, number>();
      let demand = 0, candidate: AxisPlan['nodeCandidate'] = null, nodeCost = 0;
      if (c > 0) {
        for (const node of axis.nodes) {
          const shoot = plant.definition.shoots[node.type];
          const stemDelta = Math.max(0, Math.min(1, node.stemFraction + shoot.stemRate * c) - node.stemFraction);
          const leafDelta = Math.max(0, Math.min(1, node.leafFraction + shoot.leafRate * c) - node.leafFraction);
          stemDeltas.set(node.id, stemDelta); leafDeltas.set(node.id, leafDelta);
          const currentArea = areaGeometry.nodes.get(node.id);
          leafBases.set(node.id, currentArea && node.leafFraction > EPSILON ? currentArea.area / (node.leafFraction ** 2) : 0);
        }
        const pre = { axis, growth: c, oldClock, continuousDemand: 0, nodeCandidate: null, nodeCost: 0, stemDeltas, leafDeltas, leafBases, radiusDeltas, available: Math.max(0, pools.get(axis.id)!.mobileU) } as AxisPlan;
        if (axis.state === 'resting' && plant.day >= axis.restUntil) {
          const nextType = plant.definition.shoots[axis.type].nextType;
          if (nextType) {
            axis.type = nextType; axis.activity = plant.definition.activityMode === 'shoot-type' ? plant.definition.shoots[nextType].activity! : axis.activity;
            axis.unit++; axis.state = 'active'; axis.clock = 0; axis.unitNodeCount = 0;
            axis.targetNodes = Math.floor(samplePlantRange(plant, `${axis.id}:unit-${axis.unit}:nodes`, [plant.definition.shoots[nextType].unitNodes[0], plant.definition.shoots[nextType].unitNodes[1] + 1]));
            axis.quota = Math.floor(samplePlantRange(plant, `${axis.id}:unit-${axis.unit}:quota`, [plant.definition.shoots[nextType].buds.maxLaterals[0], plant.definition.shoots[nextType].buds.maxLaterals[1] + 1]));
            pre.oldClock = 0;
            pre.growth = axis.activity * water * temperature;
          }
        }
        const woodOptions = options?.wood;
        if (woodSupport && woodOptions && pre.growth > EPSILON) {
          const potential = Math.min(1, Math.max(0, pre.growth));
          const cap = woodOptions.maxRadiusIncrementMm;
          for (const node of axis.nodes) {
            const supported = woodSupport.get(`${axis.id}\0${node.id}`) ?? 0;
            if (supported <= EPSILON) continue;
            const target = Math.sqrt(supported / (Math.PI * woodOptions.leafSurfaceToWoodCrossSectionRatio));
            if (!Number.isFinite(target)) throw new Error(`Invalid target radius for ${node.id}`);
            const increase = Math.min(cap, Math.max(0, target - node.radius)) * potential;
            if (increase > EPSILON) radiusDeltas.set(node.id, increase);
          }
        }
        pre.continuousDemand = planCost(plant, pre, coefficients, 1);
        demand = pre.continuousDemand;
        if (axis.state === 'active' && axis.unitNodeCount < axis.targetNodes && axis.clock + pre.growth >= plant.definition.shoots[axis.type].interval) {
          const preview = previewNode(plant, axis);
          if (preview) { candidate = preview; nodeCost = nodeConstructionCost(plant, preview.node, coefficients); }
          else if (nodeCount(plant) >= plant.limits.maxNodes) stopAtCapacity(plant, axis);
        }
        plans.push({ ...pre, continuousDemand: demand, nodeCandidate: candidate, nodeCost });
      } else plans.push({ axis, growth: c, oldClock, continuousDemand: 0, nodeCandidate: null, nodeCost: 0, stemDeltas, leafDeltas, leafBases, radiusDeltas, available: 0 });
    }
    for (const plan of plans) {
      if (capacityReached(plant)) break;
      const entry = entries.get(plan.axis.id)!;
      entry.continuousDemand = plan.continuousDemand;
      const realization = entry.maintenanceDeficit > EPSILON || plan.growth <= EPSILON ? 0 : fundedRealization(plant, plan, coefficients);
      entry.continuousRealization = realization;
      if (woodEnabled) {
        entry.woodVolumeDemandMm3 = secondaryWoodVolume(plan, 1);
        entry.woodVolumeRealizedMm3 = secondaryWoodVolume(plan, realization);
      }
      const spent = planCost(plant, plan, coefficients, realization);
      pools.get(plan.axis.id)!.mobileU -= spent;
      entry.construction += spent;
      for (const node of plan.axis.nodes) {
        node.stemFraction = Math.min(1, node.stemFraction + (plan.stemDeltas.get(node.id) ?? 0) * realization);
        node.radius += (plan.radiusDeltas.get(node.id) ?? 0) * realization;
        node.leafFraction = Math.min(1, node.leafFraction + (plan.leafDeltas.get(node.id) ?? 0) * realization);
        const shoot = plant.definition.shoots[node.type];
        const state = plant.day - node.bornDay >= shoot.leaf.lifespan ? 'shed' : node.leafFraction >= 1 ? 'mature' : 'expanding';
        node.leafState = state;
      }
      if (plan.growth > 0) {
        const nextClock = plan.oldClock + plan.growth;
        if (plan.nodeCandidate && entry.maintenanceDeficit <= EPSILON && pools.get(plan.axis.id)!.mobileU + EPSILON >= plan.nodeCost) {
          if (nodeCount(plant) >= plant.limits.maxNodes) {
            stopAtCapacity(plant, plan.axis);
            break;
          }
          pools.get(plan.axis.id)!.mobileU -= plan.nodeCost;
          entry.construction += plan.nodeCost; entry.nodeBirths++;
          commitNode(plant, plan.axis, plan.nodeCandidate.node, plan.nodeCandidate.buds);
          plan.axis.clock = nextClock - plant.definition.shoots[plan.axis.type].interval;
        } else if (plan.axis.unitNodeCount < plan.axis.targetNodes) plan.axis.clock = Math.min(nextClock, plant.definition.shoots[plan.axis.type].interval);
      }
      const lastNode = plan.axis.nodes.at(-1);
      if (plan.axis.state === 'active' && plan.axis.unitNodeCount >= plan.axis.targetNodes && lastNode && lastNode.stemFraction >= 1 - EPSILON) {
        const shoot = plant.definition.shoots[plan.axis.type];
        plan.axis.state = shoot.nextType === null ? 'finished' : 'resting';
        plan.axis.restUntil = plant.day + Math.floor(samplePlantRange(plant, `${plan.axis.id}:unit-${plan.axis.unit}:rest`, [shoot.restDays[0], shoot.restDays[1] + 1]));
        plan.axis.reason = shoot.nextType === null ? 'terminal-unit-complete' : 'unit-rest';
      }
    }
    if (!capacityReached(plant)) {
      const released = new Map<string, number>();
      for (const bud of plant.buds) if (bud.state === 'released') {
        const axis = plant.axes.find(candidate => candidate.id === bud.axisId)!;
        released.set(`${axis.id}:${axis.nodes[bud.nodeIndex].unit}`, (released.get(`${axis.id}:${axis.nodes[bud.nodeIndex].unit}`) ?? 0) + 1);
      }
      const dayBuds = plant.buds.filter(bud => bud.formedDay < plant.day && bud.state !== 'released' && bud.state !== 'dead');
      const budSignals = new Map(input.buds.map(signal => [signal.budId, signal]));
      const candidates: { bud: ModelBud; axis: ModelAxis; node: ModelNode; shoot: typeof plant.definition.shoots[string]; signal: BudSignal; score: number }[] = [];
      for (const bud of dayBuds) {
        const axis = plant.axes.find(candidate => candidate.id === bud.axisId)!;
        const node = axis.nodes[bud.nodeIndex], shoot = plant.definition.shoots[node.type], signal = budSignals.get(bud.id)!;
        const distal = axis.nodes.length - bud.nodeIndex - 1;
        const inhibition = axis.state === 'active' && shoot.buds.apicalControl > 0 ? distal / (distal + shoot.buds.apicalControl) : 1;
        const capacity = signal.light * water * temperature;
        const readiness = axis.activity * capacity * inhibition;
        bud.decision = { day: plant.day, readiness, capacity, distalNodes: distal, environment: environmentForResource(plant, signal.light, water, temperature) };
        let reason = 'bud-immature';
        if (plant.day - bud.formedDay >= shoot.buds.viability) { bud.state = 'dead'; reason = 'bud-expired'; }
        else if (bud.birthCompetence?.eligible === false) { bud.state = 'inhibited'; reason = 'birth-competence-ineligible'; }
        else if (plant.day - bud.formedDay < bud.delay || node.leafFraction < 0.6) { bud.state = 'waiting'; reason = 'bud-immature'; }
        else if (capacity <= 0) { bud.state = 'inhibited'; reason = 'environment-limited'; }
        else if (readiness < bud.threshold) { bud.state = 'inhibited'; reason = 'below-bud-threshold'; }
        else { candidates.push({ bud, axis, node, shoot, signal, score: readiness - bud.threshold }); continue; }
        bud.reason = reason;
      }
      candidates.sort((a, b) => b.score - a.score || a.bud.id.localeCompare(b.bud.id));
      for (const candidate of candidates) {
        if (capacityReached(plant)) break;
        const { bud, axis, node, shoot } = candidate;
        let reason = 'bud-released';
        const key = `${axis.id}:${node.unit}`;
        if (entries.get(axis.id)!.maintenanceDeficit > EPSILON) {
          bud.state = 'inhibited'; reason = 'maintenance-deficit';
        } else if (options?.budExperiment?.unitQuota !== 'bypassed' && (released.get(key) ?? 0) >= node.quota) {
          bud.state = 'inhibited'; reason = 'unit-branch-allocation';
        } else {
          const site = nodeLeafSites(plant, node)[bud.slot], angle = samplePlantRange(plant, `${bud.id}:angle`, shoot.buds.angle) * Math.PI / 180;
          const direction = add(mul(node.direction, Math.cos(angle)), mul(site.radial, Math.sin(angle)));
          const inheritedActivity = plant.definition.activityMode === 'shoot-type' ? 1 : axis.activity * shoot.buds.activity;
          const preview = previewAxis(plant, bud.childType, direction, inheritedActivity, axis, bud);
          if (!preview) { stopAtCapacity(plant, axis); reason = 'capacity-limit'; bud.state = 'inhibited'; }
          else {
            const childCost = nodeConstructionCost(plant, preview.node, coefficients), birthDemand = coefficients.budConstructionU + childCost + coefficients.childReserveU;
            const parentPool = pools.get(axis.id)!;
            if (parentPool.mobileU + EPSILON < birthDemand) { reason = 'resource-limited'; bud.state = 'inhibited'; }
            else {
              parentPool.mobileU -= coefficients.budConstructionU;
              entries.get(axis.id)!.construction += coefficients.budConstructionU; entries.get(axis.id)!.budBirths++;
              commitAxis(plant, preview);
              const childPool: AxisResource = { mobileU: 0, storageU: 0 };
              pools.set(preview.axis.id, childPool);
              entries.set(preview.axis.id, ledgerEntry(preview.axis.id, childPool, woodEnabled));
              const childEntry = entries.get(preview.axis.id)!;
              const transferred = transfer(axis.id, preview.axis.id, childCost + coefficients.childReserveU, 'child-birth');
              pools.get(preview.axis.id)!.mobileU -= childCost;
              childEntry.construction += childCost;
              childEntry.nodeBirths++;
              bud.childAxisId = preview.axis.id; bud.state = 'released';
              released.set(key, (released.get(key) ?? 0) + 1);
              if (transferred + EPSILON < childCost + coefficients.childReserveU) throw new Error('Resource child-birth transfer underflow');
            }
          }
        }
        bud.reason = reason;
      }
    }
    attachGeometry(plant);
    for (const axis of plant.axes) {
      if (!entries.has(axis.id)) entries.set(axis.id, ledgerEntry(axis.id, pools.get(axis.id)!, woodEnabled));
      const pool = pools.get(axis.id)!;
      const deposit = Math.min(Math.max(0, pool.mobileU - coefficientsWithProtection.protectedMobileU), Math.max(0, coefficients.storageCapacityU - pool.storageU));
      pool.mobileU -= deposit; pool.storageU += deposit; entries.get(axis.id)!.storageDeposit += deposit;
      pool.mobileU = Math.max(0, pool.mobileU); pool.storageU = Math.max(0, pool.storageU);
      entries.get(axis.id)!.closingMobile = pool.mobileU; entries.get(axis.id)!.closingStorage = pool.storageU;
      resource.axes[axis.id] = copyPool(pool);
    }
    diagnostics.push({ day: plant.day, input: structuredClone(input), entries: [...entries.values()], transfers });
    resource.day = plant.day;
  }
  return { plant, resource, diagnostics };
}

export function createResourcePlant(plant: PlantModel, initial: AxisResource | Record<string, AxisResource>, resource?: ResourceState) {
  const state = resource ?? createResourceState(plant, initial);
  validateResourceState(plant, state);
  return { plant: structuredClone(plant), resource: structuredClone(state), diagnostics: [] };
}

export function advanceResourcePlant(previous: ResourceAdvanceResult, days: number, inputProvider: ResourceInputProvider, coefficients: ResourceCoefficients, options?: ResourceGrowthOptions): ResourceAdvanceResult {
  return advancePlantModelWithResources(previous.plant, days, inputProvider, coefficients, previous.resource, options);
}
