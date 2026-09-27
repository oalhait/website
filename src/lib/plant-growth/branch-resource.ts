import type { Vec3 } from "./index.ts";
import type { SpecimenShoot } from "./branch-specimen.ts";
import { add, mul, unit, random, scalesFor, frame } from "./shoot-geometry.ts";

export const resourceTrialRules = Object.freeze({
  id: "juniper-source-sink-fixture-v1",
  maxSteps: 96,
  units:
    "mm, mm², mg carbon; one step is a model day, not calibrated juniper age",
  assimilationPerArea: 0.003,
  maintenanceFraction: 0.003,
  stemCarbonPerVolume: 0.25,
  leafCarbonPerArea: 0.027,
  leafAreaPerNode: 3.3,
  transferConductance: 0.18,
  deficitDaysBeforeDeath: 12,
  budConstruction: 0.01,
  budReserve: 0.025,
  initialReserve: 0.6,
  extension: Object.freeze({ nodes: 10, radius: 0.22, elongation: 0.4 }),
  compact: Object.freeze({ nodes: 12, radius: 0.14, elongation: 0.15 }),
});
type Role = "support" | "extension" | "compact";
type Segment = {
  start: Vec3;
  end: Vec3;
  direction: Vec3;
  length: number;
  targetLength: number;
  leafArea: number;
  bornStep: number;
  matureStep: number | null;
};
type Axis = {
  id: string;
  parentId: string | null;
  parentSegment: number;
  role: Role;
  base: Vec3;
  direction: Vec3;
  radius: number;
  reserve: number;
  state: "growing" | "complete" | "dead";
  deficitDays: number;
  limited: boolean;
  segments: Segment[];
};
type Bud = {
  id: string;
  parentId: string;
  segment: number;
  state: "waiting" | "released" | "suppressed";
  readyStep: number;
  chosen: boolean;
};
export type ResourceLedger = {
  axisId: string;
  opening: number;
  assimilation: number;
  maintenance: number;
  maintenanceDeficit: number;
  construction: number;
  transfer: number;
  closing: number;
};
export type ResourceTrial = {
  kind: "branch-resource-trial";
  version: 1;
  seed: number;
  step: number;
  axes: Axis[];
  buds: Bud[];
  events: { step: number; axisId: string; kind: string; detail: string }[];
  history: {
    step: number;
    samples: { axisId: string; segment: number; light: number; area: number }[];
    entries: ResourceLedger[];
    transfers: { from: string; to: string; amount: number }[];
  }[];
};
export type TrialEnvironment =
  | number
  | ((query: {
      position: Vec3;
      axisId: string;
      segment: number;
      step: number;
    }) => number);
export type TrialScenario =
  "full" | "upper-shade" | "low" | "recovery" | "dark";
export function trialEnvironment(scenario: TrialScenario): TrialEnvironment {
  switch (scenario) {
    case "full":
      return 1;
    case "upper-shade":
      return ({ position }) => (position.y > 0.1 ? 0.08 : 1);
    case "low":
      return 0.05;
    case "recovery":
      return ({ step }) => (step <= 16 ? 0.05 : 1);
    case "dark":
      return 0;
    default:
      throw new Error("Unknown light scenario.");
  }
}
function makeSegment(
  start: Vec3,
  direction: Vec3,
  length: number,
  step: number,
  mature: boolean,
): Segment {
  return {
    start,
    direction,
    end: mature ? add(start, mul(direction, length)) : { ...start },
    length: mature ? length : 0,
    targetLength: length,
    bornStep: step,
    matureStep: mature ? step : null,
    leafArea: mature ? resourceTrialRules.leafAreaPerNode : 0,
  };
}
export function createResourceTrial(seed = 1): ResourceTrial {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new Error("Seed must be an unsigned 32-bit integer.");
  const support: Axis = {
    id: "support",
    parentId: null,
    parentSegment: 0,
    role: "support",
    base: { x: 0, y: 0, z: 0 },
    direction: { x: 1, y: 0, z: 0 },
    radius: 0.55,
    reserve: resourceTrialRules.initialReserve,
    state: "complete",
    deficitDays: 0,
    limited: false,
    segments: [],
  };
  for (const length of [12, 12, 10]) {
    const segment = makeSegment(
      support.segments.at(-1)?.end ?? support.base,
      support.direction,
      length,
      0,
      true,
    );
    segment.leafArea = 0;
    support.segments.push(segment);
  }
  const axes = [support];
  for (const [i, id] of ["upper", "lower"].entries()) {
    const direction = unit({
      x: 0.6,
      y: i === 0 ? 0.8 : -0.8,
      z: (random(seed, `${id}:lean`) - 0.5) * 0.16,
    });
    const base = { ...support.segments[i].end };
    const segments: Segment[] = [];
    for (let j = 0; j < 2; j++)
      segments.push(
        makeSegment(segments.at(-1)?.end ?? base, direction, 2.2, 0, true),
      );
    axes.push({
      id,
      parentId: "support",
      parentSegment: i,
      role: "extension",
      base,
      direction,
      radius: resourceTrialRules.extension.radius,
      reserve: 0.05,
      state: "growing",
      deficitDays: 0,
      limited: false,
      segments,
    });
  }
  return {
    kind: "branch-resource-trial",
    version: 1,
    seed,
    step: 0,
    axes,
    buds: [],
    events: [],
    history: [],
  };
}
function structuralCarbon(axis: Axis) {
  return (
    0.01 +
    axis.segments.reduce(
      (sum, s) =>
        sum +
        Math.PI *
          axis.radius ** 2 *
          s.length *
          resourceTrialRules.stemCarbonPerVolume +
        s.leafArea * resourceTrialRules.leafCarbonPerArea,
      0,
    )
  );
}
function ledger(axis: Axis): ResourceLedger {
  return {
    axisId: axis.id,
    opening: axis.reserve,
    assimilation: 0,
    maintenance: 0,
    maintenanceDeficit: 0,
    construction: 0,
    transfer: 0,
    closing: axis.reserve,
  };
}
function advanceResourceTrial(
  previous: ResourceTrial,
  environment: TrialEnvironment,
): ResourceTrial {
  const plant: ResourceTrial = {
    ...previous,
    step: previous.step + 1,
    axes: previous.axes.map((a) => ({
      ...a,
      segments: a.segments.map((s) => ({ ...s })),
    })),
    buds: previous.buds.map((b) => ({ ...b })),
    events: [...previous.events],
    history: [...previous.history],
  };
  const entries = new Map(plant.axes.map((a) => [a.id, ledger(a)]));
  const samples: ResourceTrial["history"][number]["samples"] = [];
  const record = (axisId: string, kind: string, detail: string) =>
    plant.events.push({ step: plant.step, axisId, kind, detail });
  const axes = new Map(plant.axes.map((a) => [a.id, a]));
  for (const axis of plant.axes) {
    if (axis.state === "dead") continue;
    const entry = entries.get(axis.id)!;
    axis.segments.forEach((segment, i) => {
      if (segment.leafArea === 0) return;
      const light =
        typeof environment === "number"
          ? environment
          : environment({
              position: { ...segment.end },
              axisId: axis.id,
              segment: i,
              step: plant.step,
            });
      if (!Number.isFinite(light) || light < 0 || light > 1)
        throw new Error("Light must be finite and between zero and one.");
      samples.push({
        axisId: axis.id,
        segment: i,
        light,
        area: segment.leafArea,
      });
      entry.assimilation +=
        segment.leafArea * light * resourceTrialRules.assimilationPerArea;
    });
    axis.reserve += entry.assimilation;
  }
  const proposals: { from: string; to: string; amount: number }[] = [];
  const outgoing = new Map<string, number>();
  const transfers: ResourceTrial["history"][number]["transfers"] = [];
  for (const child of plant.axes) {
    if (!child.parentId || child.state === "dead") continue;
    const parent = axes.get(child.parentId)!;
    if (parent.state === "dead") continue;
    const childMass = structuralCarbon(child),
      parentMass = structuralCarbon(parent);
    const difference = parent.reserve / parentMass - child.reserve / childMass;
    const from = difference > 0 ? parent : child,
      to = difference > 0 ? child : parent;
    const amount =
      Math.abs(difference) *
      Math.min(childMass, parentMass) *
      resourceTrialRules.transferConductance;
    proposals.push({ from: from.id, to: to.id, amount });
    outgoing.set(from.id, (outgoing.get(from.id) ?? 0) + amount);
  }
  const available = new Map(
    plant.axes.map((a) => [
      a.id,
      Math.max(
        0,
        a.reserve -
          structuralCarbon(a) * resourceTrialRules.maintenanceFraction * 2,
      ),
    ]),
  );
  for (const flow of proposals) {
    const amount =
      flow.amount *
      Math.min(1, available.get(flow.from)! / (outgoing.get(flow.from) || 1));
    if (amount > 0) transfers.push({ from: flow.from, to: flow.to, amount });
    axes.get(flow.from)!.reserve -= amount;
    axes.get(flow.to)!.reserve += amount;
    entries.get(flow.from)!.transfer -= amount;
    entries.get(flow.to)!.transfer += amount;
  }
  for (const axis of plant.axes) {
    if (axis.state === "dead") continue;
    const entry = entries.get(axis.id)!;
    const demand =
      structuralCarbon(axis) * resourceTrialRules.maintenanceFraction;
    entry.maintenance = Math.min(axis.reserve, demand);
    entry.maintenanceDeficit = demand - entry.maintenance;
    axis.reserve -= entry.maintenance;
    axis.deficitDays =
      entry.maintenanceDeficit > 1e-9 ? axis.deficitDays + 1 : 0;
  }
  for (const axis of plant.axes) {
    if (axis.state === "dead") continue;
    const parentDead =
      axis.parentId && axes.get(axis.parentId)!.state === "dead";
    if (
      parentDead ||
      axis.deficitDays >= resourceTrialRules.deficitDaysBeforeDeath
    ) {
      axis.state = "dead";
      record(
        axis.id,
        "tissue-death",
        parentDead
          ? "The supporting axis died; this fixture treats descendants as disconnected from support."
          : "Twelve consecutive model days of unpaid maintenance triggered the assumed death rule. Wood is retained; photosynthesis stops.",
      );
    }
  }
  for (const bud of plant.buds) {
    const parent = axes.get(bud.parentId)!;
    if (
      bud.state !== "waiting" ||
      plant.step < bud.readyStep ||
      parent.state === "dead"
    )
      continue;
    if (!bud.chosen) {
      bud.state = "suppressed";
      record(
        parent.id,
        "bud-suppressed",
        `${bud.id}: the single architectural fate draw excluded this compact shoot.`,
      );
      continue;
    }
    const cost =
      resourceTrialRules.budConstruction + resourceTrialRules.budReserve;
    if (parent.reserve < cost) continue;
    const segment = parent.segments[bud.segment];
    const { sideways, normal } = frame(segment.direction);
    const angle =
      bud.segment * 2.4 +
      random(plant.seed, `${parent.id}:phase`) * Math.PI * 2;
    const radial = add(
      mul(sideways, Math.cos(angle)),
      mul(normal, Math.sin(angle)),
    );
    const direction = unit(add(mul(segment.direction, 0.8), mul(radial, 0.6)));
    const axis: Axis = {
      id: bud.id,
      parentId: parent.id,
      parentSegment: bud.segment,
      role: "compact",
      base: { ...segment.end },
      direction,
      radius: resourceTrialRules.compact.radius,
      reserve: resourceTrialRules.budReserve,
      state: "growing",
      deficitDays: 0,
      limited: false,
      segments: [],
    };
    const birth = ledger(axis);
    birth.opening = 0;
    birth.transfer = resourceTrialRules.budReserve;
    entries.set(axis.id, birth);
    axes.set(axis.id, axis);
    plant.axes.push(axis);
    transfers.push({
      from: parent.id,
      to: axis.id,
      amount: resourceTrialRules.budReserve,
    });
    parent.reserve -= cost;
    entries.get(parent.id)!.construction += resourceTrialRules.budConstruction;
    entries.get(parent.id)!.transfer -= resourceTrialRules.budReserve;
    bud.state = "released";
    record(
      axis.id,
      "bud-released",
      `A compact shoot began at ${parent.id} node ${bud.segment + 1}; its parent paid for the meristem and transferred a finite starting reserve.`,
    );
  }
  for (const axis of plant.axes) {
    if (axis.state !== "growing" || axis.role === "support") continue;
    const rules = resourceTrialRules[axis.role];
    let tip = axis.segments.at(-1);
    if (!tip || tip.matureStep !== null) {
      if (axis.segments.length >= rules.nodes) {
        axis.state = "complete";
        continue;
      }
      const n = axis.segments.length;
      const length =
        (axis.role === "extension" ? 1.8 : 0.55) +
        random(plant.seed, `${axis.id}:${n}:length`) *
          (axis.role === "extension" ? 0.8 : 0.3);
      const { normal } = frame(axis.direction);
      const direction = unit(
        add(
          axis.direction,
          mul(
            normal,
            (random(plant.seed, `${axis.id}:${n}:bend`) - 0.5) * 0.035,
          ),
        ),
      );
      tip = makeSegment(
        tip?.end ?? axis.base,
        direction,
        length,
        plant.step,
        false,
      );
      axis.segments.push(tip);
      axis.direction = direction;
      record(
        axis.id,
        "internode-initiated",
        `Internode ${n + 1} is initiated at zero length; extension and its leaf cohort require construction carbon.`,
      );
    }
    const potential = Math.min(rules.elongation, tip.targetLength - tip.length);
    const costPerLength =
      Math.PI * axis.radius ** 2 * resourceTrialRules.stemCarbonPerVolume +
      (resourceTrialRules.leafAreaPerNode / tip.targetLength) *
        resourceTrialRules.leafCarbonPerArea;
    const extension = Math.min(potential, axis.reserve / costPerLength);
    const spent = extension * costPerLength;
    axis.reserve = Math.max(0, axis.reserve - spent);
    entries.get(axis.id)!.construction += spent;
    const limited = extension + 1e-9 < potential;
    if (limited !== axis.limited)
      record(
        axis.id,
        limited ? "growth-limited" : "growth-recovered",
        limited
          ? "Available reserve cannot fund the potential extension after maintenance and transfer."
          : "Available reserve funds the potential extension again.",
      );
    axis.limited = limited;
    tip.length += extension;
    tip.leafArea =
      (resourceTrialRules.leafAreaPerNode * tip.length) / tip.targetLength;
    tip.end = add(tip.start, mul(tip.direction, tip.length));
    if (tip.targetLength - tip.length < 1e-10) {
      tip.matureStep = plant.step;
      record(
        axis.id,
        "internode-mature",
        `Internode ${axis.segments.length} completed; its attachment point is now fixed.`,
      );
      if (axis.role === "extension" && axis.segments.length % 3 === 0) {
        const id = `${axis.id}:compact:${axis.segments.length}`;
        plant.buds.push({
          id,
          parentId: axis.id,
          segment: axis.segments.length - 1,
          state: "waiting",
          readyStep: plant.step + 3,
          chosen: random(plant.seed, `${id}:fate`) < 0.85,
        });
      }
      if (axis.segments.length === rules.nodes) {
        axis.state = "complete";
        axis.limited = false;
        record(
          axis.id,
          "unit-complete",
          `${axis.role} shoot completed its prescribed growth unit; this is an architectural limit, not starvation.`,
        );
      }
    }
  }
  for (const axis of plant.axes) entries.get(axis.id)!.closing = axis.reserve;
  plant.history.push({
    step: plant.step,
    samples,
    entries: [...entries.values()],
    transfers,
  });
  return plant;
}
export function growResourceTrial(
  plant: ResourceTrial,
  steps = 1,
  environment: TrialEnvironment = 1,
): ResourceTrial {
  if (plant.kind !== "branch-resource-trial" || plant.version !== 1)
    throw new Error("Unsupported resource trial snapshot.");
  if (
    !Number.isInteger(steps) ||
    steps < 0 ||
    plant.step + steps > resourceTrialRules.maxSteps
  )
    throw new Error("Trial must remain within 0–96 whole model days.");
  if (
    typeof environment !== "function" &&
    (!Number.isFinite(environment) || environment < 0 || environment > 1)
  )
    throw new Error("Light must be finite and between zero and one.");
  let next = plant;
  for (let i = 0; i < steps; i++)
    next = advanceResourceTrial(next, environment);
  return next;
}
export function resourceTrialDrawing(
  plant: ResourceTrial,
  foliage = true,
): { shoots: SpecimenShoot[] } {
  return {
    shoots: plant.axes.map((axis) => {
      const points = [axis.base, ...axis.segments.map((s) => s.end)];
      let woodPointCount = 1;
      for (const s of axis.segments) {
        if (
          axis.role !== "support" &&
          axis.state !== "dead" &&
          (s.matureStep === null || plant.step - s.matureStep < 20)
        )
          break;
        woodPointCount++;
      }
      const scales =
        foliage && axis.state !== "dead"
          ? axis.segments.flatMap((s, i) => {
              if (s.leafArea === 0) return [];
              const fraction = Math.sqrt(
                s.leafArea / resourceTrialRules.leafAreaPerNode,
              );
              return scalesFor(
                [s.start, s.end, add(s.end, mul(s.direction, 0.65))],
                plant.seed,
                `${axis.id}:${i}`,
                i,
              ).map((leaf) => ({
                ...leaf,
                points: leaf.points.map((p) =>
                  add(s.end, mul(add(p, mul(s.end, -1)), fraction)),
                ),
              }));
            })
          : [];
      return {
        id: axis.id,
        parentId: axis.parentId,
        parentPoint: axis.parentSegment + 1,
        order: axis.role === "support" ? 0 : axis.role === "extension" ? 1 : 2,
        material:
          axis.role === "support" || axis.state === "dead" ? "wood" : "green",
        radius: axis.radius,
        woodRadius: axis.radius,
        woodPointCount,
        points,
        scales,
      };
    }),
  };
}
