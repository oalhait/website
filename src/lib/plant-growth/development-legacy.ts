import type { Conditions, Plant, Vec3 } from "./index.ts";

export const maxDevelopmentSteps = 240;
export const maxDevelopmentSegments = 900;
const maxAxes = 256;
const maxSamples = 50_000;
const maxSamplesPerStep = maxAxes + maxDevelopmentSegments * 3;
export const developmentParameters = Object.freeze({
  id: "juniper-development-hypothesis-v1",
  units: "meters; developmental intervals have no calibrated duration",
  budArrangement:
    "Three candidate axillary positions per mature node; rotational offset is a hypothesis.",
  resourceModel:
    "Local light × water × temperature growth-capacity proxy, without carbon allocation or self-shading.",
  leader: Object.freeze({
    nodes: Object.freeze([5, 8]),
    internodeLength: Object.freeze([0.022, 0.034]),
    restIntervals: 5,
  }),
  extension: Object.freeze({
    nodes: Object.freeze([3, 5]),
    internodeLength: Object.freeze([0.015, 0.027]),
    restIntervals: 7,
  }),
  short: Object.freeze({
    nodes: Object.freeze([1, 2]),
    internodeLength: Object.freeze([0.001, 0.0025]),
    restIntervals: 0,
  }),
  elongationPerInterval: 0.006,
  curvaturePerMeter: 1.1,
  curvatureCorrelationLength: 0.12,
  maximumAxes: maxAxes,
});
export type ShootType = "leader" | "extension" | "short";
type Segment = {
  id: string;
  parentId: string | null;
  axisId: string;
  originBudId: string | null;
  bornStep: number;
  start: Vec3;
  end: Vec3;
  direction: Vec3;
  length: number;
  targetLength: number;
  mature: boolean;
  matureStep: number | null;
  radius: number;
  leafArea: number;
};
type Axis = {
  id: string;
  parentAxisId: string | null;
  order: number;
  bornStep: number;
  shootType: ShootType;
  state: "growing" | "resting" | "arrested";
  tipId: string;
  direction: Vec3;
  curvature: Vec3;
  unit: number;
  node: number;
  unitNodes: number;
  restUntil: number;
  environmentArrested: boolean;
};
type Bud = {
  id: string;
  segmentId: string;
  axisId: string;
  bornStep: number;
  direction: Vec3;
  state: "dormant" | "released" | "suppressed" | "spent";
  shootType: "extension" | "short";
  decisionStep: number | null;
};
export type DevelopmentEvent = {
  step: number;
  organId: string;
  reason:
    | "bud-released"
    | "bud-suppressed"
    | "shoot-initiated"
    | "internode-mature"
    | "growth-unit-complete"
    | "growth-unit-resumed"
    | "short-shoot-arrest"
    | "environment-arrest"
    | "environment-recovery"
    | "ground-constrained";
  detail: string;
};
type Sample = { organId: string; conditions: Conditions };
export type DevelopmentPlant = {
  version: 2;
  profileId: string;
  seed: number;
  step: number;
  status: "growing" | "capacity" | "complete";
  segments: Segment[];
  axes: Axis[];
  buds: Bud[];
  events: DevelopmentEvent[];
  history: { step: number; samples: Sample[] }[];
};
export type DevelopmentEnvironment = (query: {
  position: Vec3;
  step: number;
  segmentId: string;
  organId: string;
  plant: DevelopmentPlant;
}) => Conditions;
const up = { x: 0, y: 1, z: 0 };
const add = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});
const scale = (v: Vec3, n: number): Vec3 => ({
  x: v.x * n,
  y: v.y * n,
  z: v.z * n,
});
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const norm = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const unit = (v: Vec3): Vec3 =>
  Math.abs(norm(v) - 1) < 1e-12 ? { ...v } : scale(v, 1 / norm(v));
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const finite = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
function random(seed: number, key: string) {
  let hash = 2166136261;
  for (const c of `${seed}:${key}`)
    hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  return ((Math.imul(hash, 0x846ca68b) ^ (hash >>> 16)) >>> 0) / 4294967296;
}
function vector(seed: number, key: string): Vec3 {
  return {
    x: random(seed, `${key}:x`) * 2 - 1,
    y: random(seed, `${key}:y`) * 2 - 1,
    z: random(seed, `${key}:z`) * 2 - 1,
  };
}
function conditionsCopy(overrides: Partial<Conditions>): Conditions {
  const c = {
    light: 1,
    water: 0.8,
    temperatureC: 22,
    lightDirection: up,
    ...overrides,
  };
  if (
    !finite(c.light, 0, 1) ||
    !finite(c.water, 0, 1) ||
    !finite(c.temperatureC, -80, 70) ||
    !c.lightDirection ||
    ![c.lightDirection.x, c.lightDirection.y, c.lightDirection.z].every((n) =>
      finite(n, -10000, 10000),
    ) ||
    norm(c.lightDirection) < 1e-8
  )
    throw new Error("Invalid developmental environment.");
  return { ...c, lightDirection: unit(c.lightDirection) };
}
const vigor = (c: Conditions) =>
  c.light * c.water * Math.max(0, 1 - Math.abs(c.temperatureC - 22) / 22);
const unitNodes = (
  seed: number,
  id: string,
  type: ShootType,
  cycle: number,
) => {
  const [min, max] = developmentParameters[type].nodes;
  return (
    min + Math.floor(random(seed, `${id}:unit:${cycle}`) * (max - min + 1))
  );
};
function event(
  plant: DevelopmentPlant,
  organId: string,
  reason: DevelopmentEvent["reason"],
  detail: string,
) {
  plant.events.push({ step: plant.step, organId, reason, detail });
}
export function createDevelopmentPlant({
  seed = 17,
}: { seed?: number } = {}): DevelopmentPlant {
  if (!finite(seed, 0, 0xffffffff) || !Number.isInteger(seed))
    throw new Error("Seed must be an unsigned 32-bit integer.");
  const direction = unit(add(up, scale(vector(seed, "initial-lean"), 0.16)));
  return {
    version: 2,
    profileId: developmentParameters.id,
    seed,
    step: 0,
    status: "growing",
    segments: [
      {
        id: "s0",
        parentId: null,
        axisId: "a0",
        originBudId: null,
        bornStep: 0,
        start: { x: 0, y: 0, z: 0 },
        end: scale(direction, 0.025),
        direction,
        length: 0.025,
        targetLength: 0.025,
        mature: true,
        matureStep: 0,
        radius: 0.001,
        leafArea: 0.0004,
      },
    ],
    axes: [
      {
        id: "a0",
        parentAxisId: null,
        order: 0,
        bornStep: 0,
        shootType: "leader",
        state: "growing",
        tipId: "s0",
        direction,
        curvature: scale(vector(seed, "a0:curvature"), 0.6),
        unit: 0,
        node: 0,
        unitNodes: unitNodes(seed, "a0", "leader", 0),
        restUntil: 0,
        environmentArrested: false,
      },
    ],
    buds: [],
    events: [],
    history: [],
  };
}
function branchDirection(parent: Vec3, azimuth: number, angle: number) {
  const tangent = unit(
    cross(parent, Math.abs(parent.y) < 0.9 ? up : { x: 1, y: 0, z: 0 }),
  );
  const normal = cross(parent, tangent);
  return unit(
    add(
      scale(parent, Math.cos(angle)),
      add(
        scale(tangent, Math.sin(angle) * Math.cos(azimuth)),
        scale(normal, Math.sin(angle) * Math.sin(azimuth)),
      ),
    ),
  );
}
function initiateSegment(
  plant: DevelopmentPlant,
  axis: Axis,
  parent: Segment,
  c: Conditions,
  originBudId: string | null,
) {
  const [min, max] = developmentParameters[axis.shootType].internodeLength;
  const targetLength =
    min +
    (max - min) *
      random(plant.seed, `${axis.id}:${axis.unit}:${axis.node}:length`);
  const retention = Math.exp(
    -targetLength / developmentParameters.curvatureCorrelationLength,
  );
  axis.curvature = add(
    scale(axis.curvature, retention),
    scale(
      vector(plant.seed, `${axis.id}:${axis.unit}:${axis.node}:bend`),
      (1 - retention) * developmentParameters.curvaturePerMeter,
    ),
  );
  const tendency = add(
    axis.curvature,
    add(
      scale(up, axis.shootType === "leader" ? 0.8 : 0.25),
      scale(c.lightDirection, 0.35 * c.light),
    ),
  );
  const perpendicular = add(
    tendency,
    scale(axis.direction, -dot(axis.direction, tendency)),
  );
  let direction = unit(add(axis.direction, scale(perpendicular, targetLength)));
  if (parent.end.y + direction.y * targetLength < 0) {
    direction = unit({ ...direction, y: Math.max(0, direction.y) });
    event(
      plant,
      axis.id,
      "ground-constrained",
      "New internode direction constrained at the ground plane; no soil collision model.",
    );
  }
  const id = `s${plant.segments.length}`;
  const segment: Segment = {
    id,
    parentId: parent.id,
    axisId: axis.id,
    originBudId,
    bornStep: plant.step,
    start: { ...parent.end },
    end: { ...parent.end },
    direction,
    length: 0,
    targetLength,
    mature: false,
    matureStep: null,
    radius: 0.0005,
    leafArea: 0,
  };
  plant.segments.push(segment);
  axis.tipId = id;
  axis.direction = direction;
  return segment;
}
function matureSegment(plant: DevelopmentPlant, axis: Axis, segment: Segment) {
  segment.mature = true;
  segment.matureStep = plant.step;
  segment.leafArea = axis.shootType === "short" ? 0.0009 : 0.0004;
  axis.node++;
  event(
    plant,
    segment.id,
    "internode-mature",
    "Target length reached; this node can now support lateral growth.",
  );
  for (let slot = 0; slot < 3; slot++) {
    const id = `${segment.id}:bud:${slot}`;
    const extension =
      axis.order < 2 &&
      random(plant.seed, `${id}:type`) < (segment.end.y < 0.1 ? 0.85 : 0.35);
    const azimuth =
      random(plant.seed, `${axis.id}:azimuth`) * Math.PI * 2 +
      (axis.node * Math.PI) / 3 +
      (slot * Math.PI * 2) / 3;
    const direction = branchDirection(
      segment.direction,
      azimuth,
      0.8 + random(plant.seed, `${id}:angle`) * 0.35,
    );
    plant.buds.push({
      id,
      segmentId: segment.id,
      axisId: axis.id,
      bornStep: plant.step,
      direction,
      state: "dormant",
      shootType: extension ? "extension" : "short",
      decisionStep: null,
    });
  }
  if (axis.node === axis.unitNodes) {
    if (axis.shootType === "short") {
      axis.state = "arrested";
      event(
        plant,
        axis.id,
        "short-shoot-arrest",
        "Compact shoot reached its finite node budget; terminal arrest is a model hypothesis.",
      );
    } else {
      axis.state = "resting";
      axis.restUntil =
        plant.step + developmentParameters[axis.shootType].restIntervals;
      event(
        plant,
        axis.id,
        "growth-unit-complete",
        "Finite shoot cohort completed; terminal rests before a later growth unit.",
      );
    }
  }
}
function advance(
  plant: DevelopmentPlant,
  environment: DevelopmentEnvironment,
): DevelopmentPlant {
  const next: DevelopmentPlant = {
    ...plant,
    step: plant.step + 1,
    segments: plant.segments.map((s) => ({ ...s })),
    axes: plant.axes.map((a) => ({ ...a })),
    buds: plant.buds.map((b) => ({ ...b })),
    events: [...plant.events],
    history: [...plant.history],
  };
  const segments = new Map(
    next.segments.map((segment) => [segment.id, segment]),
  );
  const samples: Sample[] = [];
  const conditions = new Map<string, Conditions>();
  const sampleConditions = (organId: string, segment: Segment) => {
    const c = conditionsCopy(
      environment({
        position: { ...segment.end },
        step: next.step,
        segmentId: segment.id,
        organId,
        plant,
      }),
    );
    conditions.set(organId, c);
    samples.push({ organId, conditions: c });
  };
  for (const axis of plant.axes)
    sampleConditions(axis.id, segments.get(axis.tipId)!);
  for (const bud of plant.buds) {
    if (
      bud.state === "released" ||
      (bud.state === "dormant" && next.step - bud.bornStep >= 2)
    )
      sampleConditions(bud.id, segments.get(bud.segmentId)!);
  }
  const originalAxes = [...next.axes];
  for (const bud of next.buds) {
    if (bud.state !== "dormant" || next.step - bud.bornStep < 2) continue;
    const axis = originalAxes.find((candidate) => candidate.id === bud.axisId)!;
    const segment = segments.get(bud.segmentId)!;
    const c = conditions.get(bud.id)!;
    const chance =
      axis.order >= 3
        ? 0
        : (segment.end.y < 0.1
            ? 0.16
            : axis.shootType === "short"
              ? 0.035
              : 0.085) * Math.sqrt(vigor(c));
    const released = random(next.seed, `${bud.id}:fate`) < chance;
    bud.state = released ? "released" : "suppressed";
    bud.decisionStep = next.step;
    event(
      next,
      bud.id,
      released ? "bud-released" : "bud-suppressed",
      released
        ? "One developmental decision released this bud; it can wait for growth capacity without rerolling."
        : "One developmental decision suppressed this bud permanently in this model.",
    );
  }
  for (const axis of originalAxes) {
    const c = conditions.get(axis.id)!;
    const capacity = vigor(c);
    if (axis.state === "arrested") continue;
    if (capacity < 0.01) {
      if (!axis.environmentArrested)
        event(
          next,
          axis.id,
          "environment-arrest",
          "Local environmental growth capacity is insufficient; existing geometry is retained.",
        );
      axis.environmentArrested = true;
      continue;
    }
    if (axis.environmentArrested)
      event(
        next,
        axis.id,
        "environment-recovery",
        "Local environmental growth capacity recovered.",
      );
    axis.environmentArrested = false;
    if (axis.state === "resting") {
      if (next.step < axis.restUntil) continue;
      axis.state = "growing";
      axis.unit++;
      axis.node = 0;
      axis.unitNodes = unitNodes(next.seed, axis.id, axis.shootType, axis.unit);
      event(
        next,
        axis.id,
        "growth-unit-resumed",
        "Terminal resumed a new finite shoot cohort.",
      );
    }
    let tip = segments.get(axis.tipId)!;
    if (tip.mature) {
      if (next.segments.length >= maxDevelopmentSegments) break;
      tip = initiateSegment(next, axis, tip, c, null);
      segments.set(tip.id, tip);
    }
    tip.length = Math.min(
      tip.targetLength,
      tip.length + developmentParameters.elongationPerInterval * capacity,
    );
    tip.end = add(tip.start, scale(tip.direction, tip.length));
    if (tip.length === tip.targetLength) matureSegment(next, axis, tip);
  }
  for (const bud of next.buds) {
    if (
      bud.state !== "released" ||
      next.axes.length >= maxAxes ||
      next.segments.length >= maxDevelopmentSegments
    )
      continue;
    const c = conditions.get(bud.id)!;
    if (vigor(c) < 0.01) continue;
    const parent = segments.get(bud.segmentId)!;
    const parentAxis = originalAxes.find(
      (candidate) => candidate.id === bud.axisId,
    )!;
    const id = `a${next.axes.length}`;
    const axis: Axis = {
      id,
      parentAxisId: bud.axisId,
      order: parentAxis.order + 1,
      bornStep: next.step,
      shootType: bud.shootType,
      state: "growing",
      tipId: parent.id,
      direction: bud.direction,
      curvature: scale(vector(next.seed, `${bud.id}:curvature`), 0.7),
      unit: 0,
      node: 0,
      unitNodes: unitNodes(next.seed, id, bud.shootType, 0),
      restUntil: 0,
      environmentArrested: false,
    };
    next.axes.push(axis);
    const tip = initiateSegment(next, axis, parent, c, bud.id);
    tip.length = Math.min(
      tip.targetLength,
      developmentParameters.elongationPerInterval * vigor(c),
    );
    tip.end = add(tip.start, scale(tip.direction, tip.length));
    segments.set(tip.id, tip);
    if (tip.length === tip.targetLength) matureSegment(next, axis, tip);
    bud.state = "spent";
    event(
      next,
      id,
      "shoot-initiated",
      `Released bud initiated a ${bud.shootType} shoot.`,
    );
  }
  const supported = new Map(
    next.segments.map((segment) => [segment.id, segment.leafArea]),
  );
  for (const segment of [...next.segments].reverse()) {
    const area = supported.get(segment.id)!;
    segment.radius = Math.max(
      segment.radius,
      0.0005 * Math.sqrt(1 + area / 0.0004),
    );
    if (segment.parentId)
      supported.set(segment.parentId, supported.get(segment.parentId)! + area);
  }
  next.history.push({ step: next.step, samples });
  next.status =
    next.segments.length >= maxDevelopmentSegments ||
    next.history.reduce((count, record) => count + record.samples.length, 0) >=
      maxSamples - maxSamplesPerStep
      ? "capacity"
      : next.step >= maxDevelopmentSteps
        ? "complete"
        : "growing";
  return next;
}
export function growDevelopmentPlant(
  plant: DevelopmentPlant,
  input: Partial<Conditions> | DevelopmentEnvironment = {},
  steps = 1,
): DevelopmentPlant {
  if (
    !Number.isInteger(steps) ||
    steps < 0 ||
    steps > maxDevelopmentSteps ||
    plant.step + steps > maxDevelopmentSteps
  )
    throw new Error(
      `Development is bounded to ${maxDevelopmentSteps} intervals.`,
    );
  const c = typeof input === "function" ? null : conditionsCopy(input);
  const environment = typeof input === "function" ? input : () => c!;
  let next = plant;
  for (let index = 0; index < steps && next.status === "growing"; index++)
    next = advance(next, environment);
  return next;
}
export function serializeDevelopmentPlant(plant: DevelopmentPlant): string {
  return JSON.stringify(plant);
}
function matchesReplay(expected: unknown, actual: unknown): boolean {
  if (expected === actual) return true;
  if (typeof expected === "number" && typeof actual === "number")
    return (
      Number.isFinite(actual) &&
      !Number.isInteger(expected) &&
      Math.abs(expected - actual) <= 1e-12 * Math.max(1, Math.abs(expected))
    );
  if (
    !expected ||
    !actual ||
    typeof expected !== "object" ||
    typeof actual !== "object" ||
    Array.isArray(expected) !== Array.isArray(actual)
  )
    return false;
  const left = expected as Record<string, unknown>;
  const right = actual as Record<string, unknown>;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every(
      (key) =>
        Object.hasOwn(right, key) && matchesReplay(left[key], right[key]),
    )
  );
}
export function deserializeDevelopmentPlant(json: string): DevelopmentPlant {
  if (json.length > 20_000_000)
    throw new Error("Developmental snapshot is too large.");
  const value = JSON.parse(json) as DevelopmentPlant;
  if (
    !value ||
    value.version !== 2 ||
    value.profileId !== developmentParameters.id ||
    !Number.isInteger(value.step) ||
    value.step < 0 ||
    value.step > maxDevelopmentSteps ||
    !Array.isArray(value.history) ||
    value.history.length !== value.step
  )
    throw new Error("Invalid developmental snapshot.");
  if (
    value.history.reduce(
      (count, record) =>
        count +
        (Array.isArray(record?.samples)
          ? record.samples.length
          : maxSamples + 1),
      0,
    ) > maxSamples
  )
    throw new Error("Too many developmental samples.");
  let replay = createDevelopmentPlant({ seed: value.seed });
  for (const record of value.history) {
    if (
      !record ||
      record.step !== replay.step + 1 ||
      !Array.isArray(record.samples) ||
      record.samples.length > maxSamplesPerStep
    )
      throw new Error("Invalid developmental samples.");
    let index = 0;
    replay = growDevelopmentPlant(replay, ({ organId }) => {
      const sample = record.samples[index];
      if (!sample || sample.organId !== organId)
        throw new Error("Invalid developmental sample ordering.");
      index++;
      return conditionsCopy(sample.conditions);
    });
    if (index !== record.samples.length)
      throw new Error("Unused developmental samples.");
  }
  if (!matchesReplay(replay, value))
    throw new Error(
      "Developmental snapshot does not match its recorded history.",
    );
  return replay;
}
export function developmentDrawingPlant(plant: DevelopmentPlant): Plant {
  return {
    version: 1,
    seed: plant.seed,
    step: plant.step,
    maxSegments: maxDevelopmentSegments,
    status: plant.status === "capacity" ? "capacity" : "growing",
    reserve: 0,
    profile: {
      id: plant.profileId,
      version: 1,
      internodeLength: 0.034,
      branchingProbability: 0.085,
      apicalControl: 0,
      branchAngle: 0.95,
      gravitropism: 0,
      phototropism: 0,
      tortuosity: 0,
      leafArea: 0.0004,
      leafRetention: maxDevelopmentSteps,
      resourceGain: 1,
      growthCost: 1,
    },
    segments: plant.segments,
    axes: plant.axes,
    buds: [],
    history: [],
  };
}
export function summarizeDevelopmentPlant(plant: DevelopmentPlant) {
  const points = plant.segments.flatMap((segment) => [
    segment.start,
    segment.end,
  ]);
  const span = (key: keyof Vec3) =>
    Math.max(...points.map((point) => point[key])) -
    Math.min(...points.map((point) => point[key]));
  return {
    segments: plant.segments.length,
    axes: plant.axes.length,
    height: span("y"),
    width: Math.max(span("x"), span("z")),
    activeTips: plant.axes.filter((axis) => axis.state !== "arrested").length,
    arrestedTips: plant.axes.filter((axis) => axis.state === "arrested").length,
    suppressedBuds: plant.buds.filter((bud) => bud.state === "suppressed")
      .length,
  };
}
