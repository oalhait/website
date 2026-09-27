import type { Vec3 } from "./index.ts";
import type { SpecimenShoot } from "./branch-specimen.ts";
import {
  add,
  mul,
  unit,
  difference,
  random,
  frame,
  scalesFor,
} from "./shoot-geometry.ts";

export const branchGrowthRules = Object.freeze({
  version: 2,
  maxSteps: 200,
  maxAxes: 320,
  renewalMaxSteps: 400,
  renewalMaxAxes: 1600,
  renewalWindow: 100,
  renewalProbability: Object.freeze([0.95, 0.8, 0.65, 0.45, 0.3]),
  renewalNodeRanges: Object.freeze([
    Object.freeze([30, 46]),
    Object.freeze([20, 32]),
    Object.freeze([12, 22]),
    Object.freeze([8, 16]),
    Object.freeze([6, 12]),
  ]),
  nodeLengthMm: 0.65,
  budDelay: 4,
  nodeBudSpacing: Object.freeze([18, 18, 8, 7]),
  releaseProbability: Object.freeze([0.92, 0.95, 0.85, 0.75]),
  woodAge: Object.freeze([35, 50, 110, 160, 160]),
  leafRetention: Object.freeze([45, 60, 120, 180, 180]),
});
type Node = {
  position: Vec3;
  bornStep: number;
  woody: boolean;
  leavesShed: boolean;
};
type GrowthUnit = {
  cycle: number;
  startStep: number;
  startNode: number;
  endNode: number | null;
  completedStep: number | null;
};
type TerminalDecision = {
  cycle: number;
  step: number;
  outcome: "renewed" | "inactive";
  probability: number;
  draw: number;
};
type Axis = {
  id: string;
  parentId: string | null;
  parentNode: number;
  originBudId: string | null;
  order: number;
  bornStep: number;
  nodes: Node[];
  direction: Vec3;
  curvature: Vec3;
  nodeBudget: number;
  progress: number;
  state: "extending" | "resting";
  decisionCycle: number;
  units: GrowthUnit[];
  decisions: TerminalDecision[];
};
type Bud = {
  id: string;
  axisId: string;
  node: number;
  bornStep: number;
  state: "waiting" | "spent" | "suppressed";
  decisionStep: number | null;
};
export type BranchGrowthEvent = {
  step: number;
  organId: string;
  kind:
    | "node-formed"
    | "bud-formed"
    | "bud-released"
    | "bud-suppressed"
    | "shoot-started"
    | "extension-complete"
    | "tip-renewed"
    | "tip-inactive"
    | "wood-formed"
    | "leaves-shed";
  detail: string;
};
export type GrowingBranch = {
  version: 2;
  mode: "single" | "renewing";
  cycle: number;
  seed: number;
  step: number;
  axes: Axis[];
  buds: Bud[];
  events: BranchGrowthEvent[];
  history: { step: number; capacity: number }[];
  status: "growing" | "limit";
};
function budget(seed: number, id: string, order: number) {
  const limits = [
    [158, 174],
    [40, 58],
    [24, 37],
    [16, 25],
    [10, 17],
  ][order];
  return Math.floor(
    limits[0] + random(seed, `${id}:budget`) * (limits[1] - limits[0] + 1),
  );
}
function makeAxis(
  seed: number,
  id: string,
  order: number,
  position: Vec3,
  direction: Vec3,
  step: number,
  parentId: string | null,
  parentNode: number,
  originBudId: string | null,
  cycle = 1,
): Axis {
  return {
    id,
    parentId,
    parentNode,
    originBudId,
    order,
    bornStep: step,
    nodes: [
      {
        position: { ...position },
        bornStep: step,
        woody: false,
        leavesShed: false,
      },
    ],
    direction: unit(direction),
    curvature: {
      x: (random(seed, `${id}:x`) - 0.5) * 0.015,
      y: (random(seed, `${id}:y`) - 0.5) * 0.015,
      z: (random(seed, `${id}:z`) - 0.5) * 0.015,
    },
    nodeBudget: budget(seed, id, order),
    progress: 0,
    state: "extending",
    decisionCycle: cycle,
    units: [
      {
        cycle,
        startStep: step,
        startNode: 0,
        endNode: null,
        completedStep: null,
      },
    ],
    decisions: [],
  };
}
export function createGrowingBranch(
  seed = 1,
  mode: GrowingBranch["mode"] = "single",
): GrowingBranch {
  if (mode !== "single" && mode !== "renewing")
    throw new Error("Unknown branch growth mode.");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new Error("Seed must be an unsigned 32-bit integer.");
  const axis = makeAxis(
    seed,
    "axis-0",
    0,
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0.035, z: 0 },
    0,
    null,
    0,
    null,
  );
  axis.nodes.push({
    position: mul(axis.direction, branchGrowthRules.nodeLengthMm),
    bornStep: 0,
    woody: false,
    leavesShed: false,
  });
  return {
    version: 2,
    mode,
    cycle: 1,
    seed,
    step: 0,
    axes: [axis],
    buds: [],
    events: [],
    history: [],
    status: "growing",
  };
}
function advance(previous: GrowingBranch, capacity: number): GrowingBranch {
  const branch: GrowingBranch = {
    ...previous,
    step: previous.step + 1,
    axes: previous.axes.map((a) => ({
      ...a,
      nodes: a.nodes.map((n) => ({ ...n })),
      units: a.units.map((u) => ({ ...u })),
      decisions: a.decisions.map((d) => ({ ...d })),
    })),
    buds: previous.buds.map((b) => ({ ...b })),
    events: [...previous.events],
    history: [...previous.history],
  };
  const record = (
    organId: string,
    kind: BranchGrowthEvent["kind"],
    detail: string,
  ) => branch.events.push({ step: branch.step, organId, kind, detail });
  branch.cycle =
    branch.step <= branchGrowthRules.maxSteps
      ? 1
      : 2 +
        Math.floor(
          (branch.step - branchGrowthRules.maxSteps - 1) /
            branchGrowthRules.renewalWindow,
        );
  for (const axis of branch.axes) {
    if (
      axis.state === "resting" &&
      axis.decisionCycle < branch.cycle &&
      capacity > 0
    ) {
      const probability = branchGrowthRules.renewalProbability[axis.order];
      const draw = random(branch.seed, `${axis.id}:renewal:${branch.cycle}`);
      const renewed = draw < probability;
      axis.decisionCycle = branch.cycle;
      axis.decisions.push({
        cycle: branch.cycle,
        step: branch.step,
        probability,
        draw,
        outcome: renewed ? "renewed" : "inactive",
      });
      record(
        axis.id,
        renewed ? "tip-renewed" : "tip-inactive",
        `Cycle ${branch.cycle}: draw ${draw.toFixed(3)} ${renewed ? "<" : "≥"} assumed renewal probability ${probability}. ${renewed ? "The existing tip starts another growth unit." : "The tip remains inactive for this window; it is not marked dead."}`,
      );
      if (renewed) {
        const [min, max] = branchGrowthRules.renewalNodeRanges[axis.order];
        const length = Math.floor(
          min +
            random(branch.seed, `${axis.id}:renewal-budget:${branch.cycle}`) *
              (max - min + 1),
        );
        axis.nodeBudget = axis.nodes.length - 1 + length;
        axis.units.push({
          cycle: branch.cycle,
          startStep: branch.step,
          startNode: axis.nodes.length - 1,
          endNode: null,
          completedStep: null,
        });
        axis.state = "extending";
      }
    }
    for (let i = 1; i < axis.nodes.length; i++) {
      const node = axis.nodes[i];
      const age = branch.step - node.bornStep;
      if (!node.woody && age >= branchGrowthRules.woodAge[axis.order]) {
        node.woody = true;
        record(
          `${axis.id}:node:${i}`,
          "wood-formed",
          "Tissue passed the assumed wood-maturation age; its position stays fixed.",
        );
      }
      if (
        !node.leavesShed &&
        axis.nodes[i + 1] &&
        branch.step - axis.nodes[i + 1].bornStep >=
          branchGrowthRules.leafRetention[axis.order]
      ) {
        node.leavesShed = true;
        record(
          `${axis.id}:node:${i}`,
          "leaves-shed",
          "The assumed leaf-retention interval elapsed.",
        );
      }
    }
    if (axis.state !== "extending") continue;
    axis.progress += capacity * (axis.order === 0 ? 1.35 : 1);
    while (axis.progress >= 1 && axis.nodes.length - 1 < axis.nodeBudget) {
      axis.progress -= 1;
      axis.direction = unit(
        add(
          axis.direction,
          mul(axis.curvature, branchGrowthRules.nodeLengthMm),
        ),
      );
      const position = add(
        axis.nodes.at(-1)!.position,
        mul(axis.direction, branchGrowthRules.nodeLengthMm),
      );
      const index = axis.nodes.length;
      axis.nodes.push({
        position,
        bornStep: branch.step,
        woody: false,
        leavesShed: false,
      });
      record(
        `${axis.id}:node:${index}`,
        "node-formed",
        "Tip extended by 0.65 mm; existing attachment points stay fixed.",
      );
      const spacing = branchGrowthRules.nodeBudSpacing[axis.order];
      if (spacing && index >= 6 && (index - 6) % spacing === 0) {
        const id = `${axis.id}:bud:${index}`;
        branch.buds.push({
          id,
          axisId: axis.id,
          node: index,
          bornStep: branch.step,
          state: "waiting",
          decisionStep: null,
        });
        record(
          id,
          "bud-formed",
          "A lateral opportunity formed at this new node.",
        );
      }
    }
    if (axis.nodes.length - 1 === axis.nodeBudget) {
      axis.state = "resting";
      axis.progress = 0;
      const growthUnit = axis.units.at(-1)!;
      growthUnit.endNode = axis.nodes.length - 1;
      growthUnit.completedStep = branch.step;
      record(
        axis.id,
        "extension-complete",
        "This growth unit reached its extension budget; its terminal state is now resting.",
      );
    }
  }
  const axisMap = new Map(branch.axes.map((a) => [a.id, a]));
  for (const bud of branch.buds) {
    if (
      bud.state !== "waiting" ||
      branch.step - bud.bornStep < branchGrowthRules.budDelay ||
      capacity === 0 ||
      branch.axes.length >=
        (branch.cycle > 1
          ? branchGrowthRules.renewalMaxAxes
          : branchGrowthRules.maxAxes)
    )
      continue;
    const parent = axisMap.get(bud.axisId)!;
    const release =
      random(branch.seed, `${bud.id}:release`) <
      branchGrowthRules.releaseProbability[parent.order];
    bud.decisionStep = branch.step;
    bud.state = release ? "spent" : "suppressed";
    record(
      bud.id,
      release ? "bud-released" : "bud-suppressed",
      release
        ? "This bud activated once and started a lateral shoot."
        : "This bud did not activate under the assumed fate rule.",
    );
    if (!release) continue;
    const position = parent.nodes[bud.node].position;
    const heading = unit(
      difference(position, parent.nodes[bud.node - 1].position),
    );
    const { sideways, normal } = frame(heading);
    const phase =
      (bud.node * 2.4) / branchGrowthRules.nodeBudSpacing[parent.order] +
      random(branch.seed, `${parent.id}:phase`) * Math.PI * 2;
    const radial = add(
      mul(sideways, Math.cos(phase)),
      mul(normal, Math.sin(phase)),
    );
    const direction = unit(
      add(mul(heading, parent.order === 0 ? 0.55 : 0.72), mul(radial, 0.8)),
    );
    const id = `${bud.id}:shoot`;
    branch.axes.push(
      makeAxis(
        branch.seed,
        id,
        parent.order + 1,
        position,
        direction,
        branch.step,
        parent.id,
        bud.node,
        bud.id,
        branch.cycle,
      ),
    );
    record(
      id,
      "shoot-started",
      `Lateral shoot of order ${parent.order + 1} began at an existing node.`,
    );
  }
  branch.history.push({ step: branch.step, capacity });
  if (
    branch.step ===
    (branch.mode === "renewing"
      ? branchGrowthRules.renewalMaxSteps
      : branchGrowthRules.maxSteps)
  )
    branch.status = "limit";
  return branch;
}
export function growBranch(
  branch: GrowingBranch,
  steps = 1,
  capacity = 1,
): GrowingBranch {
  if (branch.version !== 2)
    throw new Error(
      "Unsupported branch snapshot version; restart with version 2.",
    );
  const maxSteps =
    branch.mode === "renewing"
      ? branchGrowthRules.renewalMaxSteps
      : branchGrowthRules.maxSteps;
  if (!Number.isInteger(steps) || steps < 0 || branch.step + steps > maxSteps)
    throw new Error(`Growth must remain within 0–${maxSteps} whole intervals.`);
  if (!Number.isFinite(capacity) || capacity < 0 || capacity > 1)
    throw new Error("Growth capacity must be between zero and one.");
  let next = branch;
  for (let i = 0; i < steps; i++) next = advance(next, capacity);
  return next;
}
export function branchGrowthDrawing(
  branch: GrowingBranch,
  foliage = true,
): { shoots: SpecimenShoot[] } {
  const support = new Map(branch.axes.map((a) => [a.id, a.nodes.length]));
  for (const axis of [...branch.axes].reverse())
    if (axis.parentId)
      support.set(
        axis.parentId,
        support.get(axis.parentId)! + support.get(axis.id)!,
      );
  return {
    shoots: branch.axes.map((axis) => {
      const points = axis.nodes.map((n) => n.position);
      let woodPointCount = 1;
      while (
        woodPointCount < axis.nodes.length &&
        axis.nodes[woodPointCount].woody
      )
        woodPointCount++;
      const scales = foliage
        ? scalesFor(points, branch.seed, axis.id).filter(
            (_, index) => !axis.nodes[Math.floor(index / 3) + 1].leavesShed,
          )
        : [];
      return {
        id: axis.id,
        parentId: axis.parentId,
        parentPoint: axis.parentNode,
        order: axis.order,
        material: "green",
        radius: 0.24,
        woodPointCount,
        woodRadius: 0.35 + Math.sqrt(support.get(axis.id)!) / 40,
        points,
        scales,
      };
    }),
  };
}

export {
  createResourceTrial,
  growResourceTrial,
  resourceTrialDrawing,
  resourceTrialRules,
  trialEnvironment,
} from "./branch-resource.ts";
export type {
  ResourceTrial,
  ResourceLedger,
  TrialEnvironment,
  TrialScenario,
} from "./branch-resource.ts";
