import type { Vec3 } from './index.js';
import { add, mul, unit, cross, frame, random, difference } from './geometry-utils.js';
import { foliageAtBirth, nodeFoliage, validateFoliageDevelopment, type BirthFoliage, type FoliageDevelopment, type FoliageTransition } from './foliage.js';

type Range = [number, number];
export type ShootDefinition = {
  internode: Range; radius: number; phase: number; interval: number;
  stemRate: number; leafRate: number; unitNodes: Range; restDays: Range;
  nextType: string | null; curvature: number; upward: number;
  activity?: number; role?: string;
  leaf: { slots: number; leaflets: 1 | 3; length: Range; width: number; form: 'scale' | 'awl' | 'broad'; petiole: number; lifespan: number };
  buds: {
    delay: Range; threshold: Range; apicalControl: number; maxLaterals: Range; viability: number; angle: Range; activity: number;
    children: { type: string; weight: number }[];
    opportunities?: { leafSlots: number[] };
    competence?: { mode: 'at-birth'; probability: number };
  };
};
export type PlantDefinition = {
  id: string; name: string; rootType: string; direction: Vec3;
  optimumTemperature: number; temperatureRange: number;
  activityMode?: 'inherited' | 'shoot-type';
  shoots: Record<string, ShootDefinition>;
  foliageDevelopment?: FoliageDevelopment;
};
export type ModelEnvironment = { light: number; water: number; temperatureC: number };
export type EnvironmentProvider = (query: { day: number; organId: string; kind: 'apex' | 'bud'; position: Vec3 }) => ModelEnvironment;
export type ModelLimits = { maxDays: number; maxNodes: number; maxAxes: number };
export const modelLimits: ModelLimits = { maxDays: 1000, maxNodes: 3000, maxAxes: 300 };
export type ModelNode = {
  id: string; index: number; bornDay: number; type: string; unit: number; quota: number;
  phase: number; direction: Vec3; sideways: Vec3; targetLength: number;
  stemFraction: number; leafFraction: number; leafLength: number; radius: number;
  start: Vec3; end: Vec3; leafState: 'expanding' | 'mature' | 'shed';
  readonly birthFoliage?: BirthFoliage;
};
export type ModelAxis = {
  id: string; parentAxisId: string | null; parentNode: number | null; parentBudId: string | null;
  bornDay: number; type: string; role?: string; state: 'active' | 'resting' | 'finished'; reason: string;
  unit: number; unitNodeCount: number; targetNodes: number; quota: number;
  clock: number; restUntil: number; activity: number; direction: Vec3; bend: Vec3;
  nodes: ModelNode[]; environment: ModelEnvironment;
  foliagePhaseId?: string;
};
export type ModelBud = {
  id: string; axisId: string; nodeIndex: number; slot: number; formedDay: number;
  delay: number; threshold: number; childType: string; state: 'waiting' | 'inhibited' | 'released' | 'dead';
  reason: string; childAxisId: string | null;
  foliagePhaseId?: string;
  readonly birthCompetence?: Readonly<{ mode: 'at-birth'; probability: number; draw: number; eligible: boolean }>;
  decision: { day: number; readiness: number; capacity: number; distalNodes: number; environment: ModelEnvironment } | null;
};
export type ModelEvent = { day: number; axisId: string; organId: string; reason: string; foliageTransition?: FoliageTransition };
export type PlantModel = {
  version: 3; definition: PlantDefinition; seed: number; day: number;
  status: 'running' | 'capacity'; limits: ModelLimits;
  axes: ModelAxis[]; buds: ModelBud[]; events: ModelEvent[];
};
const origin = { x: 0, y: 0, z: 0 };
const ambient: ModelEnvironment = { light: 1, water: 1, temperatureC: 22 };
const canonicalVector = (v: Vec3): Vec3 => ({ x: v.x + 0, y: v.y + 0, z: v.z + 0 });
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const sample = (p: PlantModel, key: string, range: Range) => range[0] + random(p.seed, key) * (range[1] - range[0]);
const count = (p: PlantModel, key: string, range: Range) => Math.floor(sample(p, key, [range[0], range[1] + 1]));
const event = (p: PlantModel, a: ModelAxis, organId: string, reason: string) => p.events.push({ day: p.day, axisId: a.id, organId, reason });

export type NodePreview = { node: ModelNode; buds: ModelBud[] };
export type AxisPreview = { axis: ModelAxis; node: ModelNode; buds: ModelBud[] };

export const samplePlantRange = (p: PlantModel, key: string, range: Range) => sample(p, key, range);

function validateBudFormation(s: ShootDefinition) {
  const opportunities = s.buds.opportunities;
  if (opportunities !== undefined) {
    if (!opportunities || typeof opportunities !== 'object' || Array.isArray(opportunities) || Object.keys(opportunities).some(key => key !== 'leafSlots')) throw new Error('Invalid bud opportunities');
    const slots = opportunities.leafSlots;
    if (!Array.isArray(slots) || Array.from(slots).some(slot => !Number.isSafeInteger(slot) || slot < 0 || slot >= s.leaf.slots) || new Set(slots).size !== slots.length) throw new Error('Invalid bud opportunities');
  }
  const competence = s.buds.competence;
  if (competence !== undefined) {
    if (!competence || typeof competence !== 'object' || Array.isArray(competence) || Object.keys(competence).some(key => key !== 'mode' && key !== 'probability')) throw new Error('Invalid bud competence');
    if (competence.mode !== 'at-birth' || !Number.isFinite(competence.probability) || competence.probability < 0 || competence.probability > 1) throw new Error('Invalid bud competence');
  }
}

function validateDefinition(d: PlantDefinition) {
  validateFoliageDevelopment(d);
  const positive = (v: number, label: string, zero = false) => {
    if (!Number.isFinite(v) || (zero ? v < 0 : v <= 0)) throw new Error(`Invalid ${label}`);
  };
  const range = (r: Range, label: string, zero = false, integer = false) => {
    if (!Array.isArray(r) || r.length !== 2) throw new Error(`Invalid ${label}`);
    r.forEach(v => positive(v, label, zero));
    if (r[0] > r[1] || (integer && !r.every(Number.isInteger))) throw new Error(`Invalid ${label}`);
  };
  if (!d.shoots[d.rootType] || !Number.isFinite(d.optimumTemperature)) throw new Error('Invalid plant definition');
  if (d.activityMode !== undefined && d.activityMode !== 'inherited' && d.activityMode !== 'shoot-type') throw new Error('Invalid activity mode');
  if (d.activityMode === 'shoot-type' && Object.values(d.shoots).some(s => s.activity === undefined)) throw new Error('Shoot activity is required for shoot-type mode');
  positive(d.temperatureRange, 'temperature range');
  positive(Math.hypot(d.direction.x, d.direction.y, d.direction.z), 'root direction');
  for (const s of Object.values(d.shoots)) {
    range(s.internode, 'internode'); range(s.unitNodes, 'unit nodes', false, true);
    range(s.restDays, 'rest days', true, true); range(s.leaf.length, 'leaf length');
    range(s.buds.delay, 'bud delay', true); range(s.buds.threshold, 'bud threshold', true);
    range(s.buds.maxLaterals, 'lateral allocation', true, true); range(s.buds.angle, 'bud angle', true);
    if (s.activity !== undefined) {
      positive(s.activity, 'shoot activity');
      if (s.activity > 1) throw new Error('Invalid shoot activity');
    }
    if (s.role !== undefined && (typeof s.role !== 'string' || s.role.trim().length === 0)) throw new Error('Invalid shoot role');
    [s.radius, s.interval, s.stemRate, s.leafRate, s.leaf.width, s.leaf.lifespan, s.buds.viability, s.buds.activity].forEach(v => positive(v, 'growth parameter'));
    [s.phase, s.curvature, s.upward, s.leaf.petiole, s.buds.apicalControl].forEach(v => positive(v, 'growth parameter', true));
    if (![s.leaf.slots, s.leaf.leaflets].every(v => Number.isSafeInteger(v) && v > 0 && v <= 12)) throw new Error('Invalid leaf arrangement');
    validateBudFormation(s);
    if (s.interval < 1 || s.buds.activity > 1 || s.buds.angle[1] > 180 || ![1, 3].includes(s.leaf.leaflets)) throw new Error('Unsupported growth parameter');
    if (!['scale', 'awl', 'broad'].includes(s.leaf.form)) throw new Error('Invalid leaf form');
    if (s.nextType !== null && !d.shoots[s.nextType]) throw new Error('Unknown shoot transition');
    for (const child of s.buds.children) {
      if (!d.shoots[child.type]) throw new Error('Unknown child shoot type');
      positive(child.weight, 'child weight');
    }
  }
}

export function createPlantModel(definition: PlantDefinition, seed: number, limits: ModelLimits = modelLimits): PlantModel {
  validateDefinition(definition);
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error('Seed must be a uint32');
  if (!limits || typeof limits !== 'object' || Array.isArray(limits)) throw new Error('Invalid model limits');
  for (const key of ['maxDays', 'maxNodes', 'maxAxes'] as const) {
    if (!Number.isSafeInteger(limits[key]) || limits[key] < 1) throw new Error(`Invalid ${key}`);
  }
  const copiedLimits: ModelLimits = { maxDays: limits.maxDays, maxNodes: limits.maxNodes, maxAxes: limits.maxAxes };
  const p: PlantModel = { version: 3, definition: structuredClone(definition), seed, day: 0, status: 'running', limits: copiedLimits, axes: [], buds: [], events: [] };
  addAxis(p, definition.rootType, definition.direction, 1, null, null);
  attachGeometry(p);
  return p;
}

function stop(p: PlantModel, a: ModelAxis) {
  if (p.status !== 'capacity') event(p, a, a.id, 'capacity-limit');
  p.status = 'capacity';
}
function setReason(p: PlantModel, a: ModelAxis, reason: string) {
  if (a.reason !== reason) event(p, a, a.id, reason);
  a.reason = reason;
}
function configureUnit(p: PlantModel, a: ModelAxis) {
  const s = p.definition.shoots[a.type], key = `${a.id}:unit-${a.unit}`;
  a.targetNodes = count(p, `${key}:nodes`, s.unitNodes);
  a.quota = count(p, `${key}:quota`, s.buds.maxLaterals);
  a.unitNodeCount = 0;
}
function activityForShoot(p: PlantModel, type: string, inheritedActivity: number) {
  if (p.definition.activityMode !== 'shoot-type') return inheritedActivity;
  const activity = p.definition.shoots[type].activity;
  if (activity === undefined) throw new Error('Shoot activity is required for shoot-type mode');
  return activity;
}
export function previewAxis(p: PlantModel, type: string, direction: Vec3, inheritedActivity: number, parent: ModelAxis | null, bud: ModelBud | null): AxisPreview | null {
  if (p.axes.length >= p.limits.maxAxes || p.axes.reduce((n, axis) => n + axis.nodes.length, 0) >= p.limits.maxNodes) return null;
  const id = `axis-${p.axes.length}`, tangent = unit(direction), basis = frame(tangent);
  const bendAngle = random(p.seed, `${id}:bend`) * Math.PI * 2;
  const role = p.definition.shoots[type].role;
  const foliagePhaseId = parent === null ? p.definition.foliageDevelopment?.initialPhaseId : bud?.foliagePhaseId;
  const a: ModelAxis = {
    id, parentAxisId: parent?.id ?? null, parentNode: bud?.nodeIndex ?? null, parentBudId: bud?.id ?? null,
    bornDay: p.day, type, ...(role === undefined ? {} : { role }), state: 'active', reason: 'shoot-born', unit: 0, unitNodeCount: 0, targetNodes: 0, quota: 0,
    clock: 0, restUntil: 0, activity: activityForShoot(p, type, inheritedActivity), direction: tangent,
    bend: canonicalVector(add(mul(basis.sideways, Math.cos(bendAngle)), mul(basis.normal, Math.sin(bendAngle)))),
    nodes: [], environment: { ...ambient },
    ...(foliagePhaseId === undefined ? {} : { foliagePhaseId }),
  };
  configureUnit(p, a);
  const preview = previewNode(p, a);
  if (!preview) return null;
  return { axis: a, node: preview.node, buds: preview.buds };
}
export function commitAxis(p: PlantModel, preview: AxisPreview) {
  p.axes.push(preview.axis);
  commitNode(p, preview.axis, preview.node, preview.buds);
  event(p, preview.axis, preview.axis.id, 'shoot-born');
}
function addAxis(p: PlantModel, type: string, direction: Vec3, inheritedActivity: number, parent: ModelAxis | null, bud: ModelBud | null) {
  const preview = previewAxis(p, type, direction, inheritedActivity, parent, bud);
  if (!preview) { stop(p, parent!); return null; }
  commitAxis(p, preview);
  return preview.axis;
}
export function previewNode(p: PlantModel, a: ModelAxis): NodePreview | null {
  if (p.axes.reduce((n, axis) => n + axis.nodes.length, 0) >= p.limits.maxNodes) return null;
  const s = p.definition.shoots[a.type], index = a.nodes.length, id = `${a.id}:node-${index}`;
  const foliage = foliageAtBirth(p, a.type, a.foliagePhaseId);
  const previous = a.nodes.at(-1), length = sample(p, `${id}:length`, s.internode);
  const oldDirection = previous?.direction ?? a.direction;
  const direction = unit(add(oldDirection, add(mul(a.bend, s.curvature * length), mul({ x: 0, y: 0, z: 1 }, s.upward * length))));
  const oldSide = previous?.sideways ?? frame(direction).sideways;
  const projected = difference(oldSide, mul(direction, dot(oldSide, direction)));
  const sideways = Math.hypot(projected.x, projected.y, projected.z) > 1e-8 ? unit(projected) : frame(direction).sideways;
  const node: ModelNode = {
    id, index, bornDay: p.day, type: a.type, unit: a.unit, quota: a.quota,
    phase: (index * s.phase) % 360, direction, sideways: canonicalVector(sideways), targetLength: length,
    stemFraction: 0.05, leafFraction: 0.05, leafLength: sample(p, `${id}:leaf`, foliage.leaf.length), radius: s.radius * Math.sqrt(a.activity),
    start: { ...origin }, end: { ...origin }, leafState: 'expanding',
    ...(foliage.birthFoliage === undefined ? {} : { birthFoliage: foliage.birthFoliage }),
  };
  const buds: ModelBud[] = [];
  const slots = s.buds.opportunities?.leafSlots ?? Array.from({ length: s.leaf.slots }, (_, slot) => slot);
  if (s.buds.children.length) for (const slot of [...slots].sort((a, b) => a - b)) {
    const budId = `${id}:bud-${slot}`, total = s.buds.children.reduce((sum, c) => sum + c.weight, 0);
    let choice = random(p.seed, `${budId}:type`) * total;
    const child = s.buds.children.find(c => (choice -= c.weight) < 0) ?? s.buds.children.at(-1)!;
    const competence = s.buds.competence, draw = competence ? random(p.seed, `${budId}:competence`) : undefined;
    const birthCompetence = competence ? { mode: competence.mode, probability: competence.probability, draw: draw!, eligible: competence.probability === 1 || (competence.probability > 0 && draw! < competence.probability) } : undefined;
    const ineligible = birthCompetence?.eligible === false;
    buds.push({ id: budId, axisId: a.id, nodeIndex: index, slot, formedDay: p.day,
      delay: sample(p, `${budId}:delay`, s.buds.delay), threshold: sample(p, `${budId}:threshold`, s.buds.threshold),
      childType: child.type, state: ineligible ? 'inhibited' : 'waiting', reason: ineligible ? 'birth-competence-ineligible' : 'bud-immature', childAxisId: null, decision: null,
      ...(birthCompetence ? { birthCompetence } : {}),
      ...(a.foliagePhaseId === undefined ? {} : { foliagePhaseId: a.foliagePhaseId }) });
  }
  return { node, buds };
}
export function commitNode(p: PlantModel, a: ModelAxis, node: ModelNode, buds: ModelBud[]) {
  a.nodes.push(node); a.unitNodeCount++;
  event(p, a, node.id, 'node-born');
  p.buds.push(...buds);
}
function addNode(p: PlantModel, a: ModelAxis) {
  const preview = previewNode(p, a);
  if (!preview) { stop(p, a); return false; }
  commitNode(p, a, preview.node, preview.buds);
  return true;
}

export function nodeLeafSites(p: PlantModel, n: ModelNode) {
  const leaf = nodeFoliage(p, n), normal = cross(n.direction, n.sideways);
  return Array.from({ length: leaf.slots }, (_, slot) => {
    const angle = (n.phase * Math.PI) / 180 + (slot * Math.PI * 2) / leaf.slots;
    const radial = add(mul(n.sideways, Math.cos(angle)), mul(normal, Math.sin(angle)));
    return { slot, radial, base: add(n.end, mul(radial, n.radius)) };
  });
}
export function attachGeometry(p: PlantModel) {
  const axes = new Map(p.axes.map(a => [a.id, a]));
  for (const a of p.axes) {
    let start = a.parentAxisId === null ? origin : axes.get(a.parentAxisId)!.nodes[a.parentNode!].end;
    for (const node of a.nodes) {
      node.start = { ...start };
      node.end = add(start, mul(node.direction, node.targetLength * node.stemFraction));
      start = node.end;
    }
  }
}
function capacity(p: PlantModel, e: ModelEnvironment) {
  if (![e.light, e.water, e.temperatureC].every(Number.isFinite) || e.light < 0 || e.light > 1 || e.water < 0 || e.water > 1) throw new Error('Invalid environment sample');
  return Math.min(e.light, e.water) * Math.max(0, 1 - Math.abs(e.temperatureC - p.definition.optimumTemperature) / p.definition.temperatureRange);
}
function developAxis(p: PlantModel, a: ModelAxis, environment: EnvironmentProvider) {
  const e = environment({ day: p.day, organId: a.id, kind: 'apex', position: { ...a.nodes.at(-1)!.end } });
  a.environment = { ...e };
  const c = capacity(p, e);
  let growth = a.activity * c;
  for (const node of a.nodes) {
    const s = p.definition.shoots[node.type];
    node.stemFraction = Math.min(1, node.stemFraction + s.stemRate * growth);
    const leaf = nodeFoliage(p, node);
    node.leafFraction = Math.min(1, node.leafFraction + leaf.expansionRate * growth);
    const state = p.day - node.bornDay >= leaf.lifespan ? 'shed' : node.leafFraction >= 1 ? 'mature' : 'expanding';
    if (state !== node.leafState) event(p, a, node.id, `leaf-${state}`);
    node.leafState = state;
  }
  if (a.state === 'finished') return;
  if (growth <= 0) { setReason(p, a, 'environment-limited'); return; }
  if (a.state === 'resting') {
    if (p.day < a.restUntil) { setReason(p, a, 'unit-rest'); return; }
    a.type = p.definition.shoots[a.type].nextType!;
    a.activity = activityForShoot(p, a.type, a.activity);
    growth = a.activity * c;
    a.unit++; a.state = 'active'; a.clock = 0; configureUnit(p, a);
    setReason(p, a, 'unit-resumed');
  }
  const s = p.definition.shoots[a.type];
  if (a.unitNodeCount >= a.targetNodes) {
    if (a.nodes.at(-1)!.stemFraction < 1) { setReason(p, a, 'unit-expanding'); return; }
    a.state = s.nextType === null ? 'finished' : 'resting';
    a.restUntil = p.day + count(p, `${a.id}:unit-${a.unit}:rest`, s.restDays);
    setReason(p, a, s.nextType === null ? 'terminal-unit-complete' : 'unit-rest');
    return;
  }
  a.clock += growth;
  setReason(p, a, 'node-initiation');
  if (a.clock >= s.interval) {
    a.clock -= s.interval;
    if (addNode(p, a) && a.unitNodeCount >= a.targetNodes) setReason(p, a, 'unit-expanding');
  }
}
function developBuds(p: PlantModel, environment: EnvironmentProvider) {
  const axes = new Map(p.axes.map(a => [a.id, a]));
  const released = new Map<string, number>();
  for (const b of p.buds) if (b.state === 'released') {
    const n = axes.get(b.axisId)!.nodes[b.nodeIndex], key = `${b.axisId}:${n.unit}`;
    released.set(key, (released.get(key) ?? 0) + 1);
  }
  const candidates: { bud: ModelBud; axis: ModelAxis; score: number }[] = [];
  for (const b of p.buds) {
    if (b.state === 'released' || b.state === 'dead') continue;
    const a = axes.get(b.axisId)!, n = a.nodes[b.nodeIndex], s = p.definition.shoots[n.type];
    const e = environment({ day: p.day, organId: b.id, kind: 'bud', position: { ...n.end } });
    const c = capacity(p, e), distal = a.nodes.length - b.nodeIndex - 1;
    const inhibition = a.state === 'active' && s.buds.apicalControl > 0 ? distal / (distal + s.buds.apicalControl) : 1;
    const readiness = a.activity * c * inhibition;
    b.decision = { day: p.day, readiness, capacity: c, distalNodes: distal, environment: { ...e } };
    let reason: string;
    if (p.day - b.formedDay >= s.buds.viability) { b.state = 'dead'; reason = 'bud-expired'; }
    else if (b.birthCompetence?.eligible === false) { b.state = 'inhibited'; reason = 'birth-competence-ineligible'; }
    else if (p.day - b.formedDay < b.delay || n.leafFraction < 0.6) { b.state = 'waiting'; reason = 'bud-immature'; }
    else if (c <= 0) { b.state = 'inhibited'; reason = 'environment-limited'; }
    else if (readiness < b.threshold) { b.state = 'inhibited'; reason = 'below-bud-threshold'; }
    else { candidates.push({ bud: b, axis: a, score: readiness - b.threshold }); continue; }
    if (b.reason !== reason) event(p, a, b.id, reason);
    b.reason = reason;
  }
  candidates.sort((a, b) => b.score - a.score || a.bud.id.localeCompare(b.bud.id));
  for (const { bud: b, axis: a } of candidates) {
    if (p.status === 'capacity') break;
    const n = a.nodes[b.nodeIndex], s = p.definition.shoots[n.type], key = `${a.id}:${n.unit}`;
    if ((released.get(key) ?? 0) >= n.quota) {
      if (b.reason !== 'unit-branch-allocation') event(p, a, b.id, 'unit-branch-allocation');
      b.state = 'inhibited'; b.reason = 'unit-branch-allocation'; continue;
    }
    const site = nodeLeafSites(p, n)[b.slot], angle = sample(p, `${b.id}:angle`, s.buds.angle) * Math.PI / 180;
    const direction = add(mul(n.direction, Math.cos(angle)), mul(site.radial, Math.sin(angle)));
    const inheritedActivity = p.definition.activityMode === 'shoot-type' ? 1 : a.activity * s.buds.activity;
    const child = addAxis(p, b.childType, direction, inheritedActivity, a, b);
    if (child) {
      b.childAxisId = child.id; b.state = 'released'; b.reason = 'bud-released';
      event(p, a, b.id, b.reason); released.set(key, (released.get(key) ?? 0) + 1);
    }
  }
}

export function advancePlantModel(plant: PlantModel, days: number, environment: EnvironmentProvider = () => ambient): PlantModel {
  if (!Number.isSafeInteger(days) || days < 0 || days > modelLimits.maxDays) throw new Error('Advance requires 0–1000 whole model days');
  const p = structuredClone(plant);
  for (let i = 0; i < days && p.status === 'running'; i++) {
    if (p.day >= p.limits.maxDays) { stop(p, p.axes[0]); break; }
    p.day++;
    for (const a of p.axes) {
      developAxis(p, a, environment);
      if ((p.status as PlantModel['status']) === 'capacity') break;
    }
    attachGeometry(p);
    if (p.status === 'running') developBuds(p, environment);
    attachGeometry(p);
  }
  return p;
}
