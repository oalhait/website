export type BranchId = string;
export type Point = Readonly<{ x: number; y: number }>;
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
}>;
export type TreeCommand =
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
};

export function createTree(input: BonsaiTree): BonsaiTree {
  if (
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
  return { ...input, branches: input.branches.map((b) => ({ ...b })) };
}

export function applyTreeCommand(
  tree: BonsaiTree,
  command: TreeCommand,
): TreeResult {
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
    const tangent = parent
      ? Math.atan2(
          (1 - t) * (parent.control.y - parent.start.y) +
            t * (parent.end.y - parent.control.y),
          (1 - t) * (parent.control.x - parent.start.x) +
            t * (parent.end.x - parent.control.x),
        )
      : -Math.PI / 2;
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
    const result = { ...branch, start, control, end, heading };
    resolved.set(branch.id, result);
    return result;
  };
  return tree.branches.map(resolve);
}

export function drawingNumber(value: number): string {
  return value.toFixed(3);
}
