import type { Vec3 } from "./index.ts";
import type { SpecimenShoot } from "./branch-specimen.ts";
import {
  add,
  mul,
  unit,
  random,
  scalesFor,
  frame,
  leafWhorlRadial,
} from "./shoot-geometry.ts";

export const resourceTrialRules = Object.freeze({
  id: "juniper-shoot-development-v2",
  maxSteps: 300,
  units:
    "mm, mm², mg carbon; one step is a model day, not calibrated juniper age",
  assimilationPerArea: 0.003,
  maintenanceFraction: 0.003,
  stemCarbonPerVolume: 0.25,
  leafCarbonPerArea: 0.027,
  leafAreaPerNode: 3.3,
  transferConductance: 0.18,
  stressBeforeDeath: 12,
  stressRecovery: 0.5,
  livingWoodFraction: 0.15,
  protectedMaintenanceDays: 2,
  primordiumConstruction: 0.003,
  budDelay: 3,
  apicalInhibitionDistance: 2.5,
  budConstruction: 0.01,
  budReserve: 0.025,
  initialReserve: 0.6,
  extension: Object.freeze({
    nodes: 10,
    radius: 0.22,
    elongation: 0.4,
    phyllochron: 3,
    leafExpansion: 0.55,
  }),
  compact: Object.freeze({
    nodes: 12,
    radius: 0.14,
    elongation: 0.15,
    phyllochron: 3,
    leafExpansion: 0.65,
  }),
});
type Role = "support" | "extension" | "compact";
type Segment = {
  start: Vec3;
  end: Vec3;
  direction: Vec3;
  length: number;
  targetLength: number;
  leafArea: number;
  leafMatureStep: number | null;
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
  stress: number;
  nextInitiationStep: number;
  apexState: "active" | "resting" | "dead";
  restReason: "unit-limit" | "resources" | null;
  limited: boolean;
  segments: Segment[];
};
type Bud = {
  id: string;
  parentId: string;
  segment: number;
  state: "waiting" | "inhibited" | "released" | "dead";
  readyStep: number;
  leafSlot: number;
  radial: Vec3;
  threshold: number;
  reason: string;
};
type Transfer = {
  from: string;
  to: string;
  amount: number;
  purpose: "maintenance" | "exchange" | "bud";
};
type BudDecision = {
  budId: string;
  reason: string;
  inhibition: number;
  threshold: number;
  available: number;
  required: number;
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
  version: 2;
  seed: number;
  step: number;
  axes: Axis[];
  buds: Bud[];
  events: { step: number; axisId: string; kind: string; detail: string }[];
  history: {
    step: number;
    samples: { axisId: string; segment: number; light: number; area: number }[];
    entries: ResourceLedger[];
    transfers: Transfer[];
    budDecisions: BudDecision[];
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
    leafMatureStep: mature ? step : null,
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
    stress: 0,
    nextInitiationStep: 1,
    apexState: "active",
    restReason: null,
    limited: false,
    segments: [],
  };
  support.apexState = "resting";
  support.restReason = "unit-limit";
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
      stress: 0,
      nextInitiationStep: 1,
      apexState: "active",
      restReason: null,
      limited: false,
      segments,
    });
  }
  return {
    kind: "branch-resource-trial",
    version: 2,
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
    resourceTrialRules.budConstruction +
    axis.segments.reduce(
      (sum, s) =>
        sum +
        resourceTrialRules.primordiumConstruction +
        Math.PI *
          axis.radius ** 2 *
          s.length *
          resourceTrialRules.stemCarbonPerVolume +
        s.leafArea * resourceTrialRules.leafCarbonPerArea,
      0,
    )
  );
}
function maintenanceDemand(axis: Axis, step: number) {
  const tissue = axis.segments.reduce<number>((sum, s) => {
    const woody =
      axis.role === "support" ||
      (s.matureStep !== null && step - s.matureStep >= 20);
    return (
      sum +
      resourceTrialRules.primordiumConstruction +
      s.leafArea * resourceTrialRules.leafCarbonPerArea +
      Math.PI *
        axis.radius ** 2 *
        s.length *
        resourceTrialRules.stemCarbonPerVolume *
        (woody ? resourceTrialRules.livingWoodFraction : 1)
    );
  }, resourceTrialRules.budConstruction);
  return tissue * resourceTrialRules.maintenanceFraction;
}
function fundMaintenance(
  axes: Axis[],
  demands: Map<string, number>,
  transfer: (
    from: string,
    to: string,
    amount: number,
    purpose: Transfer["purpose"],
  ) => void,
) {
  const alive = axes.filter((a) => a.state !== "dead");
  const byId = new Map(alive.map((a) => [a.id, a]));
  const visited = new Set<string>();
  for (const root of alive) {
    if (visited.has(root.id)) continue;
    const component: Axis[] = [];
    const queue = [root];
    for (const a of queue) {
      if (visited.has(a.id)) continue;
      visited.add(a.id);
      component.push(a);
      if (a.parentId && byId.has(a.parentId)) queue.push(byId.get(a.parentId)!);
      queue.push(
        ...alive.filter((b) => b.parentId === a.id && !visited.has(b.id)),
      );
    }
    const supply = component.reduce((n, a) => n + a.reserve, 0);
    const demand = component.reduce((n, a) => n + demands.get(a.id)!, 0);
    const shortage = component.reduce(
      (n, a) => n + Math.max(0, demands.get(a.id)! - a.reserve),
      0,
    );
    const surplus = component.reduce(
      (n, a) => n + Math.max(0, a.reserve - demands.get(a.id)!),
      0,
    );
    const net = new Map(
      component.map((a) => {
        const ownDemand = demands.get(a.id)!;
        const target =
          supply < demand
            ? (ownDemand * supply) / demand
            : a.reserve +
              Math.max(0, ownDemand - a.reserve) -
              Math.max(0, a.reserve - ownDemand) *
                (surplus > 0 ? shortage / surplus : 0);
        return [a.id, target - a.reserve];
      }),
    );
    for (const a of [...axes].reverse()) {
      if (!net.has(a.id) || !a.parentId || !net.has(a.parentId)) continue;
      const balance = net.get(a.id)!;
      if (balance > 1e-14) transfer(a.parentId, a.id, balance, "maintenance");
      if (balance < -1e-14) transfer(a.id, a.parentId, -balance, "maintenance");
      net.set(a.parentId, net.get(a.parentId)! + balance);
    }
  }
}
function reflowGeometry(axes: Axis[]) {
  const byId = new Map(axes.map((a) => [a.id, a]));
  for (const axis of axes) {
    if (axis.parentId)
      axis.base = {
        ...byId.get(axis.parentId)!.segments[axis.parentSegment].end,
      };
    let start = axis.base;
    for (const segment of axis.segments) {
      segment.start = { ...start };
      segment.end = add(start, mul(segment.direction, segment.length));
      start = segment.end;
    }
  }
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
  const budDecisions: BudDecision[] = [];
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
  const transfers: Transfer[] = [];
  const transfer = (
    from: string,
    to: string,
    amount: number,
    purpose: Transfer["purpose"],
  ) => {
    if (amount <= 0) return;
    transfers.push({ from, to, amount, purpose });
    axes.get(from)!.reserve -= amount;
    axes.get(to)!.reserve += amount;
    entries.get(from)!.transfer -= amount;
    entries.get(to)!.transfer += amount;
  };
  const demands = new Map(
    plant.axes.map((a) => [
      a.id,
      a.state === "dead" ? 0 : maintenanceDemand(a, plant.step),
    ]),
  );
  fundMaintenance(plant.axes, demands, transfer);
  const proposals: { from: string; to: string; amount: number }[] = [];
  const outgoing = new Map<string, number>();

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
          demands.get(a.id)! * resourceTrialRules.protectedMaintenanceDays,
      ),
    ]),
  );
  for (const flow of proposals) {
    const amount =
      flow.amount *
      Math.min(1, available.get(flow.from)! / (outgoing.get(flow.from) || 1));
    transfer(flow.from, flow.to, amount, "exchange");
  }
  for (const axis of plant.axes) {
    if (axis.state === "dead") continue;
    const entry = entries.get(axis.id)!;
    const demand = demands.get(axis.id)!;
    axis.reserve = Math.max(0, axis.reserve);
    entry.maintenance = Math.min(axis.reserve, demand);
    entry.maintenanceDeficit = Math.max(0, demand - entry.maintenance);
    axis.reserve -= entry.maintenance;
    axis.deficitDays =
      entry.maintenanceDeficit > 1e-9 ? axis.deficitDays + 1 : 0;
    const fraction = demand > 0 ? entry.maintenanceDeficit / demand : 0;
    axis.stress = Math.max(
      0,
      axis.stress +
        fraction -
        (1 - fraction) * resourceTrialRules.stressRecovery,
    );
    if (axis.stress >= resourceTrialRules.stressBeforeDeath) {
      axis.state = "dead";
      axis.apexState = "dead";
      axis.limited = false;
      record(
        axis.id,
        "tissue-death",
        "Accumulated maintenance stress reached the experimental threshold. Wood remains; this axis stops assimilating and growing.",
      );
    }
  }
  const growthFunds = (axis: Axis) =>
    Math.max(
      0,
      axis.reserve -
        maintenanceDemand(axis, plant.step) *
          resourceTrialRules.protectedMaintenanceDays,
    );

  for (const bud of plant.buds) {
    if (bud.state === "released" || bud.state === "dead") continue;
    const parent = axes.get(bud.parentId)!;
    const segment = parent.segments[bud.segment];
    const settled = parent.segments
      .slice(0, bud.segment + 1)
      .every((s) => s.matureStep !== null);
    const inhibition =
      parent.restReason === "unit-limit"
        ? 0
        : Math.exp(
            -(parent.segments.length - 1 - bud.segment) /
              resourceTrialRules.apicalInhibitionDistance,
          );
    const available = growthFunds(parent);
    const required =
      resourceTrialRules.budConstruction + resourceTrialRules.budReserve;
    const reason =
      parent.state === "dead"
        ? "parent-dead"
        : !settled || plant.step < bud.readyStep
          ? "developing-node"
          : inhibition > bud.threshold
            ? "apical-inhibition"
            : available + 1e-12 < required
              ? "insufficient-reserve"
              : "released";
    budDecisions.push({
      budId: bud.id,
      reason,
      inhibition,
      threshold: bud.threshold,
      available,
      required,
    });
    if (reason !== bud.reason)
      record(parent.id, "bud-state", `${bud.id}: ${reason}.`);
    bud.reason = reason;
    bud.state =
      reason === "parent-dead"
        ? "dead"
        : reason === "developing-node"
          ? "waiting"
          : "inhibited";
    if (reason !== "released") continue;
    const direction = unit(
      add(mul(segment.direction, 0.8), mul(bud.radial, 0.6)),
    );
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
      stress: 0,
      nextInitiationStep: 1,
      apexState: "active",
      restReason: null,
      limited: false,
      segments: [],
    };
    const birth = ledger(axis);
    birth.opening = 0;
    axis.reserve = 0;
    entries.set(axis.id, birth);
    axes.set(axis.id, axis);
    plant.axes.push(axis);
    parent.reserve -= resourceTrialRules.budConstruction;
    transfer(parent.id, axis.id, resourceTrialRules.budReserve, "bud");
    entries.get(parent.id)!.construction += resourceTrialRules.budConstruction;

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
    const atLimit = axis.segments.length >= rules.nodes;
    const canInitiate =
      growthFunds(axis) >= resourceTrialRules.primordiumConstruction;
    const restReason = atLimit
      ? "unit-limit"
      : canInitiate
        ? null
        : "resources";
    if (axis.restReason !== restReason)
      record(
        axis.id,
        "apex-state",
        restReason
          ? `Initiation rests: ${restReason}. Existing organs can continue expanding.`
          : "The apex can initiate organs again.",
      );
    axis.apexState = restReason ? "resting" : "active";
    axis.restReason = restReason;
    if (!atLimit && canInitiate && plant.step >= axis.nextInitiationStep) {
      const n = axis.segments.length;
      const length =
        (axis.role === "extension" ? 1.8 : 0.55) +
        random(plant.seed, `${axis.id}:${n}:length`) *
          (axis.role === "extension" ? 0.8 : 0.3);
      const { normal, sideways } = frame(axis.direction);
      const direction = unit(
        add(
          add(
            axis.direction,
            mul(
              sideways,
              (random(plant.seed, `${axis.id}:${n}:lateral-bend`) - 0.5) *
                0.035,
            ),
          ),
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
      axis.reserve -= resourceTrialRules.primordiumConstruction;
      entries.get(axis.id)!.construction +=
        resourceTrialRules.primordiumConstruction;
      axis.nextInitiationStep = plant.step + rules.phyllochron;
      axis.segments.push(tip);
      if (axis.role === "extension" && (n + 1) % 3 === 0) {
        const id = `${axis.id}:compact:${n + 1}`;
        const leafSlot = Math.floor(random(plant.seed, `${id}:leaf-slot`) * 3);
        plant.buds.push({
          id,
          parentId: axis.id,
          segment: n,
          leafSlot,
          radial: leafWhorlRadial(direction, n, leafSlot),
          threshold: 0.25 + random(plant.seed, `${id}:activation`) * 0.3,
          state: "waiting",
          reason: "developing-node",
          readyStep: plant.step + resourceTrialRules.budDelay,
        });
      }
      axis.direction = direction;
      record(
        axis.id,
        "internode-initiated",
        `Internode ${n + 1} is initiated at zero length; extension and its leaf cohort require construction carbon.`,
      );
    }
    const potentials = axis.segments.map((s) => ({
      stem: Math.max(0, Math.min(rules.elongation, s.targetLength - s.length)),
      leaf: Math.max(
        0,
        Math.min(
          rules.leafExpansion,
          resourceTrialRules.leafAreaPerNode - s.leafArea,
        ),
      ),
    }));
    const stemCost =
      Math.PI * axis.radius ** 2 * resourceTrialRules.stemCarbonPerVolume;
    const demand = potentials.reduce(
      (n, p) =>
        n + p.stem * stemCost + p.leaf * resourceTrialRules.leafCarbonPerArea,
      0,
    );
    const fraction = demand > 0 ? Math.min(1, growthFunds(axis) / demand) : 1;
    const spent = demand * fraction;
    axis.reserve = Math.max(0, axis.reserve - spent);
    entries.get(axis.id)!.construction += spent;
    const limited = demand > 0 && fraction < 1 - 1e-9;
    if (limited !== axis.limited)
      record(
        axis.id,
        limited ? "growth-limited" : "growth-recovered",
        limited
          ? "The shared organ demand exceeds this shoot's available construction reserve."
          : "The shoot can fund its potential organ expansion again.",
      );
    axis.limited = limited;
    axis.segments.forEach((segment, i) => {
      segment.length += potentials[i].stem * fraction;
      segment.leafArea += potentials[i].leaf * fraction;
      if (
        segment.matureStep === null &&
        segment.targetLength - segment.length < 1e-10
      ) {
        segment.matureStep = plant.step;
        record(
          axis.id,
          "internode-mature",
          `Internode ${i + 1} finished extending.`,
        );
      }
      if (
        segment.leafMatureStep === null &&
        resourceTrialRules.leafAreaPerNode - segment.leafArea < 1e-10
      ) {
        segment.leafMatureStep = plant.step;
        record(
          axis.id,
          "leaves-mature",
          `Leaf cohort ${i + 1} finished expanding.`,
        );
      }
    });
    if (axis.segments.length === rules.nodes) {
      axis.apexState = "resting";
      axis.restReason = "unit-limit";
      if (
        axis.segments.every(
          (s) => s.matureStep !== null && s.leafMatureStep !== null,
        )
      ) {
        axis.state = "complete";
        axis.limited = false;
        record(
          axis.id,
          "unit-complete",
          "All organs in the prescribed unit finished expanding; the apex rests. Renewal is not modeled.",
        );
      }
    }
  }
  reflowGeometry(plant.axes);
  for (const axis of plant.axes) entries.get(axis.id)!.closing = axis.reserve;
  plant.history.push({
    step: plant.step,
    samples,
    entries: [...entries.values()],
    transfers,
    budDecisions,
  });
  return plant;
}
export function growResourceTrial(
  plant: ResourceTrial,
  steps = 1,
  environment: TrialEnvironment = 1,
): ResourceTrial {
  if (plant.kind !== "branch-resource-trial" || plant.version !== 2)
    throw new Error("Unsupported resource trial snapshot.");
  if (
    !Number.isInteger(steps) ||
    steps < 0 ||
    plant.step + steps > resourceTrialRules.maxSteps
  )
    throw new Error(
      `Trial must remain within 0–${resourceTrialRules.maxSteps} whole model days.`,
    );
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
