import {
  defaultTreeConfiguration,
  validateTreeConfiguration,
} from "./tree-configuration.ts";
import type { TreeConfiguration } from "./tree-configuration.ts";

export type BranchId = string;
export type Point = Readonly<{ x: number; y: number }>;
export type FoliageCluster = Readonly<{
  at: number;
  angle: number;
  length: number;
  shape: "crest" | "open" | "swept" | "drooping";
  leafForm?: "scale" | "awl";
  light: number;
}>;
export type TreeBranch = Readonly<{
  id: BranchId;
  name: string;
  parentId: BranchId | null;
  attachment: number;
  angle: number;
  length: number;
  radius: number;
  bend: number;
  foliage: number;
  wired: boolean;
  profile?: readonly Point[];
  foliageProfile?: readonly FoliageCluster[];
  wood?: "living" | "deadwood";
  role?: "trunk" | "limb" | "shoot" | "root";
}>;
export type BonsaiTree = Readonly<{
  version: 1;
  id: string;
  species: "juniper";
  age: number;
  pot: "pale-green-diamond" | "weathered-oval";
  branches: readonly TreeBranch[];
  configuration?: TreeConfiguration;
  form?: "reference" | "upright" | "windswept" | "cascade";
}>;
export type TreeCommand =
  | { type: "configure"; changes: Partial<TreeConfiguration> }
  | {
      type: "reshape";
      branchId: BranchId;
      changes: Partial<
        Pick<TreeBranch, "length" | "radius" | "angle" | "foliage">
      >;
    }
  | { type: "prune" | "wire" | "unwire"; branchId: BranchId }
  | { type: "bend"; branchId: BranchId; degrees: number }
  | { type: "trim"; branchId: BranchId; amount: number }
  | { type: "grow"; years: number };
export type TreeResult =
  | { ok: true; tree: BonsaiTree }
  | { ok: false; error: string };
export type ResolvedBranch = TreeBranch & {
  start: Point;
  control: Point;
  control2?: Point;
  end: Point;
  heading: number;
  spine?: readonly Point[];
};

export function createTree(input: BonsaiTree): BonsaiTree {
  if (input.configuration) validateTreeConfiguration(input.configuration);
  if (
    (input.form !== undefined &&
      !["reference", "upright", "windswept", "cascade"].includes(input.form)) ||
    input.version !== 1 ||
    !input.id ||
    input.species !== "juniper" ||
    (input.pot !== "pale-green-diamond" && input.pot !== "weathered-oval") ||
    !Number.isFinite(input.age) ||
    input.age < 0
  )
    throw new Error("Invalid tree identity or age.");
  if (!input.branches.length || input.branches.length > 256)
    throw new Error("A tree needs between 1 and 256 branches.");
  const ids = new Set(input.branches.map((b) => b.id));
  if (ids.size !== input.branches.length)
    throw new Error("Branch IDs must be unique.");
  if (input.branches.filter((b) => b.parentId === null).length !== 1)
    throw new Error("A tree needs exactly one trunk.");
  const byId = new Map(input.branches.map((b) => [b.id, b]));
  for (const branch of input.branches) {
    if (
      branch.foliageProfile &&
      (branch.foliageProfile.length > 16 ||
        branch.foliageProfile.some(
          (cluster) =>
            ![cluster.at, cluster.angle, cluster.length, cluster.light].every(
              Number.isFinite,
            ) ||
            cluster.at < 0 ||
            cluster.at > 1 ||
            Math.abs(cluster.angle) > 180 ||
            cluster.length <= 0 ||
            cluster.length > 40 ||
            cluster.light < 0 ||
            cluster.light > 1 ||
            (cluster.leafForm !== undefined &&
              !["scale", "awl"].includes(cluster.leafForm)) ||
            !["crest", "open", "swept", "drooping"].includes(cluster.shape),
        ))
    )
      throw new Error("Invalid authored foliage cluster.");
    if (
      branch.profile &&
      (branch.profile.length < 2 ||
        branch.profile.length > 32 ||
        branch.profile[0].x !== 0 ||
        branch.profile[0].y !== 0 ||
        branch.profile.some(
          (p) =>
            !Number.isFinite(p.x) ||
            !Number.isFinite(p.y) ||
            Math.abs(p.x) > 3 ||
            Math.abs(p.y) > 3,
        ))
    )
      throw new Error(
        "Profiles need 2–32 finite points starting at the branch origin.",
      );
    if (
      branch.role === "trunk" &&
      branch.parentId !== null &&
      (branch.attachment !== 1 || byId.get(branch.parentId)?.role !== "trunk")
    )
      throw new Error(
        "Trunk sections must continue from the end of another trunk section.",
      );
    if (
      input.branches.filter(
        (child) => child.parentId === branch.id && child.role === "trunk",
      ).length > 1
    )
      throw new Error("Trunk sections must form one continuous chain.");
    if (
      (branch.wood !== undefined &&
        !["living", "deadwood"].includes(branch.wood)) ||
      (branch.role !== undefined &&
        !["trunk", "limb", "shoot", "root"].includes(branch.role)) ||
      !branch.id ||
      !branch.name ||
      typeof branch.wired !== "boolean" ||
      ![
        branch.attachment,
        branch.angle,
        branch.length,
        branch.radius,
        branch.bend,
        branch.foliage,
      ].every(Number.isFinite) ||
      branch.attachment < 0 ||
      branch.attachment > 1 ||
      branch.length <= 0 ||
      branch.length > 400 ||
      branch.radius <= 0 ||
      branch.radius > 40 ||
      Math.abs(branch.angle) > 180 ||
      Math.abs(branch.bend) > 80 ||
      branch.foliage < 0 ||
      branch.foliage > 1
    )
      throw new Error(`Invalid branch: ${branch.id}`);
    const visited = new Set([branch.id]);
    let parentId = branch.parentId;
    while (parentId !== null) {
      const parent = byId.get(parentId);
      if (!parent || visited.has(parentId))
        throw new Error("Branches must form one connected, acyclic tree.");
      visited.add(parentId);
      parentId = parent.parentId;
    }
  }
  return {
    ...input,
    ...(input.configuration
      ? { configuration: { ...input.configuration } }
      : {}),
    branches: input.branches.map((b) => ({
      ...b,
      ...(b.profile ? { profile: b.profile.map((p) => ({ ...p })) } : {}),
      ...(b.foliageProfile
        ? {
            foliageProfile: b.foliageProfile.map((cluster) => ({ ...cluster })),
          }
        : {}),
    })),
  };
}

export function applyTreeCommand(
  tree: BonsaiTree,
  command: TreeCommand,
): TreeResult {
  if (command.type === "configure") {
    try {
      return {
        ok: true,
        tree: createTree({
          ...tree,
          configuration: validateTreeConfiguration({
            ...defaultTreeConfiguration,
            ...tree.configuration,
            ...command.changes,
          }),
        }),
      };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error ? error.message : "Invalid configuration.",
      };
    }
  }
  if (command.type === "reshape") {
    if (!tree.branches.some((b) => b.id === command.branchId))
      return { ok: false, error: "That branch is no longer on the tree." };
    try {
      return {
        ok: true,
        tree: createTree({
          ...tree,
          branches: tree.branches.map((b) =>
            b.id === command.branchId ? { ...b, ...command.changes } : b,
          ),
        }),
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : "Invalid branch shape.",
      };
    }
  }
  if (command.type === "grow") {
    if (
      !Number.isFinite(command.years) ||
      command.years <= 0 ||
      command.years > 5
    )
      return { ok: false, error: "Advance between 0 and 5 years." };
    return {
      ok: true,
      tree: {
        ...tree,
        age: tree.age + command.years,
        branches: tree.branches.map((b) => ({
          ...b,
          radius: Math.min(40, b.radius * (1 + 0.04 * command.years)),
          foliage:
            b.foliage > 0 ? Math.min(1, b.foliage + 0.07 * command.years) : 0,
        })),
      },
    };
  }
  const selected = tree.branches.find((b) => b.id === command.branchId);
  if (!selected)
    return { ok: false, error: "That branch is no longer on the tree." };
  const affected = new Set([selected.id]);
  if (command.type === "prune" || command.type === "trim") {
    let previous = 0;
    while (previous !== affected.size) {
      previous = affected.size;
      for (const branch of tree.branches)
        if (branch.parentId && affected.has(branch.parentId))
          affected.add(branch.id);
    }
  }
  if (command.type === "prune") {
    if (
      selected.parentId === null ||
      selected.role === "trunk" ||
      selected.role === "root"
    )
      return {
        ok: false,
        error: "The trunk and surface roots cannot be pruned.",
      };
    return {
      ok: true,
      tree: {
        ...tree,
        branches: tree.branches.filter((b) => !affected.has(b.id)),
      },
    };
  }
  if (
    command.type === "bend" &&
    (!selected.wired ||
      !Number.isFinite(command.degrees) ||
      Math.abs(command.degrees) > 80)
  )
    return {
      ok: false,
      error: "Wire the branch first; bend within −80° and 80°.",
    };
  if (
    command.type === "trim" &&
    (!Number.isFinite(command.amount) ||
      command.amount <= 0 ||
      command.amount > 1)
  )
    return { ok: false, error: "Trim an amount between 0 and 1." };
  return {
    ok: true,
    tree: {
      ...tree,
      branches: tree.branches.map((b) =>
        !(command.type === "trim" ? affected.has(b.id) : b.id === selected.id)
          ? b
          : {
              ...b,
              ...(command.type === "wire" ? { wired: true } : {}),
              ...(command.type === "unwire" ? { wired: false } : {}),
              ...(command.type === "bend" ? { bend: command.degrees } : {}),
              ...(command.type === "trim"
                ? {
                    foliage:
                      b.foliage === 0
                        ? 0
                        : Math.max(
                            Math.min(0.08, b.foliage),
                            b.foliage * (1 - command.amount),
                          ),
                  }
                : {}),
            },
      ),
    },
  };
}

export function branchPoint(branch: ResolvedBranch, t: number): Point {
  if (branch.spine) {
    const points = branch.spine;
    const at = Math.max(0, Math.min(1, t)) * (points.length - 1),
      index = Math.min(points.length - 2, Math.floor(at)),
      f = at - index;
    const a = points[Math.max(0, index - 1)],
      b = points[index],
      c = points[index + 1],
      d = points[Math.min(points.length - 1, index + 2)];
    const value = (key: "x" | "y") =>
      0.5 *
      (2 * b[key] +
        (-a[key] + c[key]) * f +
        (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * f * f +
        (-a[key] + 3 * b[key] - 3 * c[key] + d[key]) * f * f * f);
    return { x: value("x"), y: value("y") };
  }
  const u = 1 - t;
  if (branch.control2)
    return {
      x:
        u ** 3 * branch.start.x +
        3 * u * u * t * branch.control.x +
        3 * u * t * t * branch.control2.x +
        t ** 3 * branch.end.x,
      y:
        u ** 3 * branch.start.y +
        3 * u * u * t * branch.control.y +
        3 * u * t * t * branch.control2.y +
        t ** 3 * branch.end.y,
    };
  return {
    x:
      u * u * branch.start.x +
      2 * u * t * branch.control.x +
      t * t * branch.end.x,
    y:
      u * u * branch.start.y +
      2 * u * t * branch.control.y +
      t * t * branch.end.y,
  };
}

export function resolveBranches(tree: BonsaiTree): ResolvedBranch[] {
  const resolved = new Map<BranchId, ResolvedBranch>();
  const source = new Map(tree.branches.map((b) => [b.id, b]));
  const resolve = (branch: TreeBranch): ResolvedBranch => {
    const existing = resolved.get(branch.id);
    if (existing) return existing;
    const parent =
      branch.parentId === null ? null : resolve(source.get(branch.parentId)!);
    const t = branch.attachment;
    const start = parent ? branchPoint(parent, t) : { x: 400, y: 560 };
    const tangent = parent ? branchDirection(parent, t) : -Math.PI / 2;
    const heading = tangent + (branch.angle * Math.PI) / 180;
    const endHeading = heading + (branch.bend * Math.PI) / 180;
    const control = {
      x: start.x + Math.cos(heading) * branch.length * 0.55,
      y: start.y + Math.sin(heading) * branch.length * 0.55,
    };
    const end = {
      x: control.x + Math.cos(endHeading) * branch.length * 0.45,
      y: control.y + Math.sin(endHeading) * branch.length * 0.45,
    };
    const spine = branch.profile?.map((p, i, points) => {
      const angle =
        heading + ((branch.bend * Math.PI) / 180) * (i / (points.length - 1));
      return {
        x:
          start.x +
          branch.length * (p.x * Math.cos(angle) - p.y * Math.sin(angle)),
        y:
          start.y +
          branch.length * (p.x * Math.sin(angle) + p.y * Math.cos(angle)),
      };
    });
    const result = {
      ...branch,
      start,
      control,
      end: spine?.at(-1) ?? end,
      heading,
      ...(spine ? { spine } : {}),
    };
    resolved.set(branch.id, result);
    return result;
  };
  return tree.branches.map(resolve);
}

export function drawingNumber(value: number): string {
  return value.toFixed(3);
}

export function branchDirection(branch: ResolvedBranch, t: number) {
  const a = branchPoint(branch, Math.max(0, t - 0.0001)),
    b = branchPoint(branch, Math.min(1, t + 0.0001));
  return Math.atan2(b.y - a.y, b.x - a.x);
}
