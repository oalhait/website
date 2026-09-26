export type Vec3 = Readonly<{ x: number; y: number; z: number }>;
export type Conditions = Readonly<{
  light: number;
  water: number;
  temperatureC: number;
  lightDirection: Vec3;
}>;
export type SpeciesProfile = Readonly<{
  id: string;
  version: number;
  internodeLength: number;
  branchingProbability: number;
  apicalControl: number;
  branchAngle: number;
  gravitropism: number;
  phototropism: number;
  tortuosity: number;
  leafArea: number;
  leafRetention: number;
  resourceGain: number;
  growthCost: number;
  lateralBuds?: 1 | 2;
  basalBranching?: number;
  terminalProbability?: number;
  flushLength?: number;
  restLength?: number;
}>;
export type Segment = Readonly<{
  id: string;
  parentId: string | null;
  axisId: string;
  originBudId: string | null;
  bornStep: number;
  start: Vec3;
  end: Vec3;
  radius: number;
  leafArea: number;
}>;
export type Axis = Readonly<{
  id: string;
  parentAxisId: string | null;
  order: number;
  bornStep: number;
}>;
export type Bud = Readonly<{
  id: string;
  segmentId: string;
  axisId: string;
  kind: "terminal" | "lateral";
  state: "ready" | "dormant" | "spent";
  bornStep: number;
  direction: Vec3;
}>;
export type GrowthRecord = Readonly<{
  step: number;
  available: number;
  spent: number;
  newSegments: readonly string[];
  samples: readonly Readonly<{ segmentId: string; conditions: Conditions }>[];
}>;
export type Plant = Readonly<{
  version: 1;
  seed: number;
  profile: SpeciesProfile;
  step: number;
  maxSegments: number;
  status: "growing" | "capacity" | "history-capacity";
  reserve: number;
  axes: readonly Axis[];
  segments: readonly Segment[];
  buds: readonly Bud[];
  history: readonly GrowthRecord[];
}>;
export type Environment = (
  query: Readonly<{
    position: Vec3;
    step: number;
    segmentId: string;
    plant: Plant;
  }>,
) => Conditions;

export const californiaJuniper: SpeciesProfile = Object.freeze({
  id: "juniperus-californica-exploratory",
  version: 1,
  internodeLength: 0.035,
  branchingProbability: 0.24,
  apicalControl: 0.42,
  branchAngle: 0.95,
  gravitropism: 0.1,
  phototropism: 0.12,
  tortuosity: 0.16,
  leafArea: 0.003,
  leafRetention: 14,
  resourceGain: 460,
  growthCost: 1,
});

const up: Vec3 = { x: 0, y: 1, z: 0 };
const origin: Vec3 = { x: 0, y: 0, z: 0 };
const add = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.x + b.x,
  y: a.y + b.y,
  z: a.z + b.z,
});
const scale = (v: Vec3, s: number): Vec3 => ({
  x: v.x * s,
  y: v.y * s,
  z: v.z * s,
});
const subtract = (a: Vec3, b: Vec3) => add(a, scale(b, -1));
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const length = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
function unit(v: Vec3, fallback: Vec3 = up): Vec3 {
  const magnitude = length(v);
  if (magnitude < 1e-12) return { ...fallback };
  if (Math.abs(magnitude - 1) < 1e-12) return { ...v };
  return scale(v, 1 / magnitude);
}
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const sorted = <T extends { id: string }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const validNumber = (n: unknown, min: number, max: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
const validVector = (v: Vec3) =>
  v && [v.x, v.y, v.z].every((n) => validNumber(n, -10000, 10000));
const integer = (n: unknown, min: number, max: number): n is number =>
  validNumber(n, min, max) && Number.isInteger(n);

function random(seed: number, key: string) {
  let hash = 2166136261;
  for (const character of `${seed}:${key}`)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

function validateProfile(p: SpeciesProfile) {
  if (
    !p ||
    typeof p.id !== "string" ||
    !p.id ||
    p.id.length > 128 ||
    !integer(p.version, 1, 1000) ||
    !integer(p.lateralBuds === undefined ? 1 : p.lateralBuds, 1, 2) ||
    !validNumber(
      p.basalBranching === undefined ? 1.6 : p.basalBranching,
      0,
      5,
    ) ||
    !validNumber(
      p.terminalProbability === undefined ? 0.8 : p.terminalProbability,
      0,
      1,
    ) ||
    !integer(p.flushLength === undefined ? 1 : p.flushLength, 1, 1000) ||
    !integer(p.restLength === undefined ? 0 : p.restLength, 0, 1000) ||
    !validNumber(p.internodeLength, 0.001, 1) ||
    !validNumber(p.branchAngle, 0.1, 1.5) ||
    !validNumber(p.leafArea, 0.00001, 1) ||
    !integer(p.leafRetention, 1, 1000) ||
    !validNumber(p.resourceGain, 1, 10000) ||
    !validNumber(p.growthCost, 0.01, 100) ||
    ![
      p.branchingProbability,
      p.apicalControl,
      p.gravitropism,
      p.phototropism,
      p.tortuosity,
    ].every((n) => validNumber(n, 0, 1))
  )
    throw new Error("Invalid species profile.");
}

function conditionsCopy(c: Conditions): Conditions {
  if (
    !c ||
    !validNumber(c.light, 0, 1) ||
    !validNumber(c.water, 0, 1) ||
    !validNumber(c.temperatureC, -80, 70) ||
    !validVector(c.lightDirection) ||
    length(c.lightDirection) < 1e-8
  )
    throw new Error(
      "Environment needs light and water in [0, 1], temperature in Celsius, and a nonzero light direction.",
    );
  return {
    light: c.light,
    water: c.water,
    temperatureC: c.temperatureC,
    lightDirection: unit(c.lightDirection),
  };
}

export function uniformEnvironment(
  overrides: Partial<Conditions> = {},
): Environment {
  const conditions = conditionsCopy({
    light: 1,
    water: 0.8,
    temperatureC: 22,
    lightDirection: up,
    ...overrides,
  });
  return () => ({
    ...conditions,
    lightDirection: { ...conditions.lightDirection },
  });
}

export function canopyEnvironment(background: Environment): Environment {
  let previousSegments: readonly Segment[] | undefined;
  let foliage: readonly Segment[] = [];
  return (query) => {
    if (query.plant.segments !== previousSegments) {
      previousSegments = query.plant.segments;
      foliage = sorted(previousSegments).filter(
        (segment) => segment.leafArea > 0,
      );
    }
    const conditions = conditionsCopy(background(query));
    let cover = 0;
    for (const segment of foliage) {
      if (segment.id === query.segmentId) continue;
      const delta = subtract(segment.end, query.position);
      const along = dot(delta, conditions.lightDirection);
      if (along <= 0) continue;
      const distance = length(
        subtract(delta, scale(conditions.lightDirection, along)),
      );
      cover +=
        (segment.leafArea / 0.006) * Math.exp((-distance * distance) / 0.0025);
    }
    return { ...conditions, light: conditions.light * Math.exp(-0.45 * cover) };
  };
}

export function createPlant(
  options: {
    seed?: number;
    profile?: SpeciesProfile;
    maxSegments?: number;
  } = {},
): Plant {
  const {
    seed = 17,
    profile = californiaJuniper,
    maxSegments = 1500,
  } = options;
  if (!Number.isSafeInteger(seed) || !integer(maxSegments, 1, 10000))
    throw new Error("Invalid seed or segment capacity.");
  validateProfile(profile);
  return {
    version: 1,
    seed,
    profile: { ...profile },
    step: 0,
    maxSegments,
    status: maxSegments === 1 ? "capacity" : "growing",
    reserve: 0,
    axes: [{ id: "a0", parentAxisId: null, order: 0, bornStep: 0 }],
    segments: [
      {
        id: "s0",
        parentId: null,
        axisId: "a0",
        originBudId: null,
        bornStep: 0,
        start: origin,
        end: { x: 0, y: 0.025, z: 0 },
        radius: 0.0015,
        leafArea: profile.leafArea,
      },
    ],
    buds: [
      {
        id: "b0",
        segmentId: "s0",
        axisId: "a0",
        kind: "terminal",
        state: "ready",
        bornStep: 0,
        direction: up,
      },
    ],
    history: [],
  };
}

const historySampleLimit = 50_000;
function growthStatus(
  segmentCount: number,
  maxSegments: number,
  samples: number,
): Plant["status"] {
  if (segmentCount >= maxSegments) return "capacity";
  return samples + segmentCount > historySampleLimit
    ? "history-capacity"
    : "growing";
}

const vigor = (c: Conditions) =>
  c.light * c.water * Math.max(0, 1 - Math.abs(c.temperatureC - 22) / 22);

function lateralDirection(
  direction: Vec3,
  angle: number,
  azimuth: number,
): Vec3 {
  const reference = Math.abs(direction.y) < 0.9 ? up : { x: 1, y: 0, z: 0 };
  const first = unit(cross(direction, reference));
  const second = cross(direction, first);
  return unit(
    add(
      scale(direction, Math.cos(angle)),
      scale(
        add(scale(first, Math.cos(azimuth)), scale(second, Math.sin(azimuth))),
        Math.sin(angle),
      ),
    ),
  );
}

function stepPlant(plant: Plant, environment: Environment): Plant {
  const step = plant.step + 1;
  const p = plant.profile;
  const segments = sorted(plant.segments).map((s) => ({ ...s }));
  const axes = sorted(plant.axes).map((a) => ({ ...a }));
  const buds = sorted(plant.buds).map((b) => ({ ...b }));
  const bySegment = new Map(segments.map((s) => [s.id, s]));
  const byAxis = new Map(axes.map((a) => [a.id, a]));
  const samples = segments.map((segment) => ({
    segmentId: segment.id,
    conditions: conditionsCopy(
      environment({
        position: { ...segment.end },
        step,
        segmentId: segment.id,
        plant,
      }),
    ),
  }));
  const local = new Map(samples.map((s) => [s.segmentId, s.conditions]));
  const income = segments.reduce(
    (sum, s) => sum + s.leafArea * vigor(local.get(s.id)!) * p.resourceGain,
    0,
  );
  const available = plant.reserve + income;
  let budget = available;
  const newSegments: string[] = [];
  const flushLength = p.flushLength ?? 1;
  const extending =
    (step - 1) % (flushLength + (p.restLength ?? 0)) < flushLength;
  const candidates = buds
    .filter((b) => extending && b.state !== "spent")
    .map((bud) => {
      const parent = bySegment.get(bud.segmentId)!;
      const conditions = local.get(parent.id)!;
      const strength = vigor(conditions);
      const axis = byAxis.get(bud.axisId)!;
      const terminal = bud.kind === "terminal";
      const age = step - bud.bornStep;
      const basal = parent.bornStep < 5;
      const chance = terminal
        ? (p.terminalProbability ?? 0.8)
        : (p.branchingProbability *
            (basal ? (p.basalBranching ?? 1.6) : 1) *
            (1 - p.apicalControl)) /
          (1 + axis.order * 0.2);
      const eligible =
        strength > 0.02 &&
        (terminal || age >= 2) &&
        random(plant.seed, `${bud.id}:${step}:activate`) <
          chance * Math.sqrt(strength);
      const priority =
        strength *
        (terminal ? 1 + p.apicalControl : 1) *
        (0.7 + random(plant.seed, `${bud.id}:${step}:priority`) * 0.6);
      return { bud, parent, conditions, strength, axis, eligible, priority };
    })
    .filter((c) => c.eligible)
    .sort((a, b) => b.priority - a.priority || (a.bud.id < b.bud.id ? -1 : 1));
  for (const { bud, parent, conditions, strength, axis } of candidates) {
    if (segments.length >= plant.maxSegments || budget < p.growthCost) break;
    const branch = bud.kind === "lateral";
    const axisId = branch ? `a${axes.length}` : axis.id;
    if (branch)
      axes.push({
        id: axisId,
        parentAxisId: axis.id,
        order: axis.order + 1,
        bornStep: step,
      });
    const jitter: Vec3 = {
      x: random(plant.seed, `${bud.id}:${step}:x`) - 0.5,
      y: random(plant.seed, `${bud.id}:${step}:y`) - 0.5,
      z: random(plant.seed, `${bud.id}:${step}:z`) - 0.5,
    };
    const direction = unit(
      add(
        add(bud.direction, scale(jitter, p.tortuosity)),
        add(
          scale(up, p.gravitropism),
          scale(conditions.lightDirection, p.phototropism),
        ),
      ),
      bud.direction,
    );
    const extension =
      (p.internodeLength *
        (0.6 + 0.4 * strength) *
        (0.75 + 0.5 * random(plant.seed, `${bud.id}:${step}:length`))) /
      (1 + axis.order * 0.12);
    const id = `s${segments.length}`;
    segments.push({
      id,
      parentId: parent.id,
      axisId,
      originBudId: bud.id,
      bornStep: step,
      start: { ...parent.end },
      end: add(parent.end, scale(direction, extension)),
      radius: 0.0008,
      leafArea: p.leafArea,
    });
    if (branch) {
      bud.state = "spent";
      buds.push({
        id: `${id}:tip`,
        segmentId: id,
        axisId,
        kind: "terminal",
        state: "ready",
        bornStep: step,
        direction,
      });
    } else {
      bud.segmentId = id;
      bud.direction = direction;
    }
    for (let lateral = 0; lateral < (p.lateralBuds ?? 1); lateral++) {
      buds.push({
        id: lateral === 0 ? `${id}:lateral` : `${id}:lateral-${lateral}`,
        segmentId: id,
        axisId,
        kind: "lateral",
        state: "dormant",
        bornStep: step,
        direction: lateralDirection(
          direction,
          p.branchAngle * (0.8 + 0.4 * random(plant.seed, `${id}:angle`)),
          random(plant.seed, `${id}:azimuth`) * Math.PI * 2 + lateral * Math.PI,
        ),
      });
    }
    budget -= p.growthCost;
    newSegments.push(id);
  }
  const supported = new Map<string, number>();
  for (const segment of [...segments].sort(
    (a, b) => b.bornStep - a.bornStep || (a.id < b.id ? -1 : 1),
  )) {
    segment.leafArea =
      step - segment.bornStep < p.leafRetention ? p.leafArea : 0;
    const area = (supported.get(segment.id) ?? 0) + segment.leafArea;
    supported.set(segment.id, area);
    if (segment.parentId)
      supported.set(
        segment.parentId,
        (supported.get(segment.parentId) ?? 0) + area,
      );
    const target = 0.0008 * Math.sqrt(1 + area / p.leafArea);
    segment.radius = Math.max(segment.radius, target);
  }
  return {
    ...plant,
    step,
    reserve: Math.min(budget, p.growthCost * 3),
    status: growthStatus(
      segments.length,
      plant.maxSegments,
      plant.history.reduce((sum, record) => sum + record.samples.length, 0) +
        samples.length,
    ),
    segments: sorted(segments),
    axes: sorted(axes),
    buds: sorted(buds),
    history: [
      ...plant.history,
      { step, available, spent: available - budget, newSegments, samples },
    ],
  };
}

export function growPlant(
  plant: Plant,
  environment: Environment = uniformEnvironment(),
  steps = 1,
): Plant {
  if (!integer(steps, 0, 1000) || plant.step + steps > 1000)
    throw new Error("Use whole growth intervals up to a total of 1,000.");
  let result = plant;
  for (let i = 0; i < steps && result.status === "growing"; i++)
    result = stepPlant(result, environment);
  return result;
}

export function serializePlant(plant: Plant): string {
  return JSON.stringify(plant);
}

export function deserializePlant(json: string): Plant {
  if (json.length > 30_000_000) throw new Error("Snapshot exceeds 30 MB.");
  const p = JSON.parse(json) as Plant;
  if (
    !p ||
    p.version !== 1 ||
    !Number.isSafeInteger(p.seed) ||
    !integer(p.step, 0, 1000) ||
    !integer(p.maxSegments, 1, 10000) ||
    !validNumber(p.reserve, 0, 300) ||
    !["growing", "capacity", "history-capacity"].includes(p.status) ||
    !Array.isArray(p.segments) ||
    !Array.isArray(p.axes) ||
    !Array.isArray(p.buds) ||
    !Array.isArray(p.history)
  )
    throw new Error("Invalid plant snapshot.");
  validateProfile(p.profile);
  if (
    p.segments.length < 1 ||
    p.segments.length > p.maxSegments ||
    p.axes.length > p.segments.length ||
    p.buds.length > p.segments.length * (1 + (p.profile.lateralBuds ?? 1)) ||
    p.history.length !== p.step
  )
    throw new Error("Invalid organ counts or history.");
  const unique = (items: readonly { id: string }[]) =>
    items.every((i) => i && typeof i.id === "string" && i.id.length > 0) &&
    new Set(items.map((i) => i.id)).size === items.length;
  if (![p.segments, p.axes, p.buds].every(unique))
    throw new Error("Organ IDs must be unique.");
  const maximumRadius = Math.max(0.0015, 0.0008 * Math.sqrt(1 + p.maxSegments));
  const segments = new Map(p.segments.map((s) => [s.id, s]));
  const axes = new Map(p.axes.map((a) => [a.id, a]));
  const buds = new Map(p.buds.map((b) => [b.id, b]));
  for (const [i, segment] of [...p.segments]
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
    .entries()) {
    const parent =
      segment.parentId === null ? null : segments.get(segment.parentId);
    if (
      segment.id !== `s${i}` ||
      !axes.has(segment.axisId) ||
      !integer(segment.bornStep, 0, p.step) ||
      !validVector(segment.start) ||
      !validVector(segment.end) ||
      length(subtract(segment.end, segment.start)) < 1e-8 ||
      !validNumber(segment.radius, 0.000001, maximumRadius) ||
      ![0, p.profile.leafArea].includes(segment.leafArea) ||
      (i === 0
        ? segment.parentId !== null ||
          segment.bornStep !== 0 ||
          segment.originBudId !== null
        : !parent ||
          parent.bornStep >= segment.bornStep ||
          !buds.has(segment.originBudId!) ||
          length(subtract(parent.end, segment.start)) > 1e-10)
    )
      throw new Error("Invalid segment or attachment.");
    const segmentLength = length(subtract(segment.end, segment.start));
    if (
      i === 0
        ? Math.abs(segmentLength - 0.025) > 1e-10
        : segmentLength > p.profile.internodeLength * 1.25 + 1e-10
    )
      throw new Error("Segment geometry exceeds the growth model bounds.");
  }
  for (const [i, axis] of [...p.axes]
    .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
    .entries()) {
    const parent =
      axis.parentAxisId === null ? null : axes.get(axis.parentAxisId);
    if (
      axis.id !== `a${i}` ||
      !integer(axis.bornStep, 0, p.step) ||
      !integer(axis.order, 0, 1000) ||
      (i === 0
        ? axis.parentAxisId !== null || axis.order !== 0
        : !parent ||
          parent.bornStep >= axis.bornStep ||
          axis.order !== parent.order + 1)
    )
      throw new Error("Invalid axis.");
  }
  const terminalAxes = new Set<string>();
  for (const bud of p.buds) {
    if (bud.kind === "terminal") {
      if (bud.state !== "ready" || terminalAxes.has(bud.axisId))
        throw new Error("An axis needs exactly one terminal bud.");
      terminalAxes.add(bud.axisId);
    } else if (bud.state === "ready")
      throw new Error("Invalid lateral bud state.");
    if (
      segments.get(bud.segmentId)?.axisId !== bud.axisId ||
      !axes.has(bud.axisId) ||
      !integer(bud.bornStep, 0, p.step) ||
      !["terminal", "lateral"].includes(bud.kind) ||
      !["ready", "dormant", "spent"].includes(bud.state) ||
      !validVector(bud.direction) ||
      Math.abs(length(bud.direction) - 1) > 1e-8
    )
      throw new Error("Invalid bud.");
  }
  if (terminalAxes.size !== p.axes.length)
    throw new Error("An axis needs exactly one terminal bud.");
  p.history.forEach((record, i) => {
    if (
      !record ||
      record.step !== i + 1 ||
      !validNumber(record.available, 0, 1e10) ||
      !validNumber(record.spent, 0, record.available) ||
      !Array.isArray(record.newSegments) ||
      record.newSegments.some(
        (id: string) => segments.get(id)?.bornStep !== record.step,
      ) ||
      !Array.isArray(record.samples)
    )
      throw new Error("Invalid growth record.");
    for (const sample of record.samples) {
      if (!sample || !segments.has(sample.segmentId))
        throw new Error("Invalid environment sample.");
      conditionsCopy(sample.conditions);
    }
  });
  const sampleCount = p.history.reduce(
    (sum, record) => sum + record.samples.length,
    0,
  );
  if (
    sampleCount > historySampleLimit ||
    p.status !== growthStatus(p.segments.length, p.maxSegments, sampleCount)
  )
    throw new Error("Invalid history capacity or status.");
  return p;
}
