import { branchPoint, createTree, resolveBranches } from "./tree-model.ts";
import type {
  BonsaiTree,
  Point,
  ResolvedBranch,
  TreeBranch,
} from "./tree-model.ts";

export type GardenTreeOptions = Readonly<{
  seed?: number;
  density?: number;
  spread?: number;
}>;
export type WoodDrawing = Readonly<{
  id: string;
  center: readonly Point[];
  outline: readonly Point[];
  radii: readonly number[];
  grain: readonly (readonly Point[])[];
  deadwood: boolean;
  radius: number;
  trunk: boolean;
}>;
export type FoliageSpray = Readonly<{
  id: string;
  branchId: string;
  origin: Point;
  angle: number;
  length: number;
  tone: number;
}>;
export type TreeDrawing = Readonly<{
  wood: readonly WoodDrawing[];
  sprays: readonly FoliageSpray[];
  wires: readonly { id: string; points: readonly Point[] }[];
}>;

export const majorBranches = [
  "low-left",
  "left-pad",
  "crown",
  "right-pad",
] as const;
const offset = { x: 600, y: 80 };
const radians = Math.PI / 180;

function randomFrom(key: string) {
  let seed = 2166136261;
  for (let i = 0; i < key.length; i++)
    seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function resolveRawGardenTree(tree: BonsaiTree): ResolvedBranch[] {
  return resolveBranches(tree).map((b) => ({
    ...b,
    start: { x: b.start.x + offset.x, y: b.start.y + offset.y },
    control: { x: b.control.x + offset.x, y: b.control.y + offset.y },
    end: { x: b.end.x + offset.x, y: b.end.y + offset.y },
  }));
}

export function resolveGardenTree(tree: BonsaiTree): ResolvedBranch[] {
  const raw = resolveRawGardenTree(tree);
  const source = new Map(raw.map((b) => [b.id, b]));
  const resolved = new Map<string, ResolvedBranch>();
  function resolve(branch: ResolvedBranch): ResolvedBranch {
    const existing = resolved.get(branch.id);
    if (existing) return existing;
    const parent = branch.parentId
      ? resolve(source.get(branch.parentId)!)
      : null;
    let result: ResolvedBranch;
    if (branch.role === "trunk") {
      const previous = branch.parentId
        ? source.get(branch.parentId)!.start
        : branch.start;
      const next =
        raw.find((b) => b.parentId === branch.id && b.role === "trunk")?.end ??
        branch.end;
      result = {
        ...branch,
        control: {
          x: branch.start.x + (branch.end.x - previous.x) / 6,
          y: branch.start.y + (branch.end.y - previous.y) / 6,
        },
        control2: {
          x: branch.end.x - (next.x - branch.start.x) / 6,
          y: branch.end.y - (next.y - branch.start.y) / 6,
        },
      };
    } else if (parent) {
      const start = branchPoint(parent, branch.attachment);
      const angle =
        tangent(parent, branch.attachment) -
        tangent(source.get(branch.parentId!)!, branch.attachment);
      const transform = (p: Point): Point => ({
        x:
          start.x +
          (p.x - branch.start.x) * Math.cos(angle) -
          (p.y - branch.start.y) * Math.sin(angle),
        y:
          start.y +
          (p.x - branch.start.x) * Math.sin(angle) +
          (p.y - branch.start.y) * Math.cos(angle),
      });
      result =
        branch.role === "root"
          ? {
              ...branch,
              start,
              control: {
                x: branch.control.x,
                y: Math.min(640, branch.control.y),
              },
              end: { x: branch.end.x, y: Math.min(640, branch.end.y) },
            }
          : {
              ...branch,
              start,
              control: transform(branch.control),
              end: transform(branch.end),
            };
    } else result = branch;
    resolved.set(branch.id, result);
    return result;
  }
  return raw.map(resolve);
}

function tangent(branch: ResolvedBranch, t: number) {
  const u = 1 - t;
  if (branch.control2)
    return Math.atan2(
      u * u * (branch.control.y - branch.start.y) +
        2 * u * t * (branch.control2.y - branch.control.y) +
        t * t * (branch.end.y - branch.control2.y),
      u * u * (branch.control.x - branch.start.x) +
        2 * u * t * (branch.control2.x - branch.control.x) +
        t * t * (branch.end.x - branch.control2.x),
    );
  return Math.atan2(
    u * (branch.control.y - branch.start.y) +
      t * (branch.end.y - branch.control.y),
    u * (branch.control.x - branch.start.x) +
      t * (branch.end.x - branch.control.x),
  );
}

export function createGardenTree(options: GardenTreeOptions = {}): BonsaiTree {
  const { seed = 17, density = 0.86, spread = 1 } = options;
  if (
    !Number.isSafeInteger(seed) ||
    !Number.isFinite(density) ||
    density < 0 ||
    density > 1 ||
    !Number.isFinite(spread) ||
    spread < 0.7 ||
    spread > 1.2
  )
    throw new Error("Use an integer seed, density 0–1 and spread 0.7–1.2.");
  const branches: TreeBranch[] = [];
  const tree: BonsaiTree = {
    version: 1,
    id: `garden-juniper-${seed}`,
    species: "juniper",
    age: 6,
    pot: "weathered-oval",
    branches,
  };
  function add(
    id: string,
    name: string,
    parentId: string | null,
    end: Point,
    radius: number,
    bend = 0,
    attachment = 1,
    foliage = 0,
    wood: "living" | "deadwood" = "living",
    role: "trunk" | "limb" | "shoot" | "root" = "limb",
  ) {
    const parent = parentId
      ? resolveRawGardenTree(tree).find((b) => b.id === parentId)!
      : null;
    const start = parent
      ? branchPoint(parent, attachment)
      : { x: 1000, y: 640 };
    const base = parent ? tangent(parent, attachment) : -Math.PI / 2;
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const bx = 0.55 + 0.45 * Math.cos(bend * radians),
      by = 0.45 * Math.sin(bend * radians);
    const heading = Math.atan2(dy, dx) - Math.atan2(by, bx);
    const angle = (((heading - base) / radians + 540) % 360) - 180;
    branches.push({
      id,
      name,
      parentId,
      attachment,
      angle,
      length: Math.hypot(dx, dy) / Math.hypot(bx, by),
      radius,
      bend,
      foliage,
      wired: false,
      wood,
      role,
    });
  }
  add(
    "trunk",
    "Trunk base",
    null,
    { x: 982, y: 608 },
    21,
    -48,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "trunk-heel",
    "Trunk heel",
    "trunk",
    { x: 972, y: 584 },
    18,
    35,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "trunk-turn",
    "Trunk sweep",
    "trunk-heel",
    { x: 918, y: 554 },
    17,
    42,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "trunk-hollow",
    "Trunk hollow",
    "trunk-turn",
    { x: 902, y: 531 },
    14,
    55,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "trunk-rise",
    "Trunk return",
    "trunk-hollow",
    { x: 925, y: 505 },
    12,
    40,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "trunk-neck",
    "Trunk neck",
    "trunk-rise",
    { x: 937, y: 482 },
    10,
    -32,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "trunk-top",
    "Upper trunk",
    "trunk-neck",
    { x: 948, y: 463 },
    8,
    -38,
    1,
    0,
    "living",
    "trunk",
  );
  add(
    "low-left",
    "Lower left branch",
    "trunk-rise",
    { x: 756, y: 598 },
    5.5,
    -18,
    0.3,
    density * 0.3,
  );
  add(
    "left-pad",
    "Middle left branch",
    "trunk-top",
    { x: 813, y: 498 },
    4.8,
    16,
    0.4,
    density * 0.3,
  );
  add(
    "crown",
    "Crown",
    "trunk-top",
    { x: 929, y: 412 },
    4,
    -30,
    1,
    density * 0.3,
  );
  add(
    "right-pad",
    "Right branch",
    "trunk-top",
    { x: 1062, y: 478 },
    4.5,
    -28,
    0.77,
    density * 0.3,
  );
  const pads: Record<string, readonly Point[]> = {
    "low-left": [
      { x: 838, y: 549 },
      { x: 812, y: 554 },
      { x: 787, y: 549 },
      { x: 754, y: 570 },
      { x: 736, y: 596 },
      { x: 769, y: 607 },
      { x: 837, y: 582 },
    ],
    "left-pad": [
      { x: 885, y: 479 },
      { x: 863, y: 472 },
      { x: 840, y: 477 },
      { x: 821, y: 490 },
      { x: 804, y: 507 },
      { x: 855, y: 507 },
      { x: 902, y: 491 },
    ],
    crown: [
      { x: 969, y: 430 },
      { x: 977, y: 409 },
      { x: 950, y: 399 },
      { x: 929, y: 394 },
      { x: 904, y: 408 },
      { x: 886, y: 428 },
      { x: 915, y: 435 },
    ],
    "right-pad": [
      { x: 992, y: 451 },
      { x: 1017, y: 459 },
      { x: 1041, y: 470 },
      { x: 1066, y: 478 },
      { x: 1037, y: 490 },
      { x: 1006, y: 489 },
      { x: 980, y: 476 },
    ],
  };
  for (const major of majorBranches) {
    const rng = randomFrom(`${seed}:${major}`);
    const base = resolveRawGardenTree(tree).find((b) => b.id === major)!;
    pads[major].forEach((p, i) => {
      const id = `${major}/${i + 1}`;
      const end = {
        x: base.start.x + (p.x - base.start.x) * spread + (rng() - 0.5) * 5,
        y: p.y + (rng() - 0.5) * 5,
      };
      const attachment = 0.25 + (i / 7) * 0.72;
      add(
        id,
        `${branches.find((b) => b.id === major)!.name} · shoot ${i + 1}`,
        major,
        end,
        1.6 + rng() * 0.65,
        (rng() - 0.5) * 48,
        attachment,
        density * 0.45,
        "living",
        "shoot",
      );
      for (let j = 0; j < 4; j++) {
        const theta = -Math.PI + (j / 3) * Math.PI + (rng() - 0.5) * 0.45;
        const reach = 9 + rng() * 10;
        add(
          `${id}/${j + 1}`,
          `Shoot ${i + 1} · tip ${j + 1} (${major})`,
          id,
          {
            x: end.x + Math.cos(theta) * reach,
            y: end.y + Math.sin(theta) * reach * 0.7 + rng() * 3,
          },
          0.5 + rng() * 0.35,
          (rng() - 0.5) * 40,
          0.65 + rng() * 0.35,
          density,
          "living",
          "shoot",
        );
      }
    });
  }
  add(
    "jin-base",
    "Old deadwood",
    "trunk",
    { x: 1013, y: 579 },
    6.5,
    31,
    0.12,
    0,
    "deadwood",
  );
  add(
    "jin-high",
    "Deadwood spire",
    "jin-base",
    { x: 1034, y: 520 },
    3.7,
    24,
    1,
    0,
    "deadwood",
  );
  add(
    "jin-right",
    "Deadwood fork",
    "jin-base",
    { x: 1063, y: 576 },
    3.2,
    -22,
    0.75,
    0,
    "deadwood",
  );
  add(
    "jin-left",
    "Old upper snag",
    "trunk-top",
    { x: 847, y: 443 },
    2.4,
    35,
    0.8,
    0,
    "deadwood",
  );
  add(
    "jin-low",
    "Hollow snag",
    "trunk-rise",
    { x: 955, y: 592 },
    2.8,
    -42,
    0.16,
    0,
    "deadwood",
  );
  for (let i = 0; i < 6; i++) {
    add(
      `root-${i}`,
      `Surface root ${i + 1}`,
      "trunk",
      { x: 954 + i * 20, y: 640 - Math.sin(i) * 2 },
      4.5 - Math.abs(i - 2.5) * 0.7,
      (i - 2.5) * 12,
      0.13,
      0,
      "living",
      "root",
    );
  }
  return createTree(tree);
}

export const gardenTree = createGardenTree();

export function buildTreeDrawing(tree: BonsaiTree): TreeDrawing {
  const resolved = resolveGardenTree(tree);
  const byId = new Map(resolved.map((b) => [b.id, b]));
  const depth = (branch: ResolvedBranch): number =>
    branch.parentId ? 1 + depth(byId.get(branch.parentId)!) : 0;
  const ordered = [...resolved].sort(
    (a, b) => depth(a) - depth(b) || a.id.localeCompare(b.id),
  );
  const wood: WoodDrawing[] = [],
    sprays: FoliageSpray[] = [],
    wires: { id: string; points: Point[] }[] = [];
  for (const branch of ordered) {
    const rng = randomFrom(`${tree.id}:${branch.id}:wood`);
    const count = Math.max(12, Math.ceil(branch.length / 2.4));
    const center: Point[] = [],
      left: Point[] = [],
      right: Point[] = [],
      radii: number[] = [];
    const continuation = resolved.find(
      (b) => b.parentId === branch.id && b.role === "trunk",
    );
    const tipRatio = continuation
      ? continuation.radius / branch.radius
      : branch.role === "trunk"
        ? 0.48
        : branch.wood === "deadwood"
          ? 0.035
          : 0.12;
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        p = branchPoint(branch, t),
        angle = tangent(branch, t);
      const rough =
        (rng() - 0.5) *
        Math.min(1.8, branch.radius * 0.26) *
        Math.sin(Math.PI * t);
      const radius =
        branch.radius *
          (1 - (1 - tipRatio) * t) *
          (1 +
            (branch.role === "trunk" ? 0.12 : 0.04) *
              Math.sin(t * Math.PI) *
              Math.sin(t * Math.PI * 3)) +
        rough;
      const normal = { x: -Math.sin(angle), y: Math.cos(angle) };
      center.push(p);
      radii.push(radius);
      left.push({ x: p.x + normal.x * radius, y: p.y + normal.y * radius });
      right.push({ x: p.x - normal.x * radius, y: p.y - normal.y * radius });
    }
    const grain: Point[][] = [];
    const grainCount = Math.ceil(branch.radius * 2.2);
    for (let n = 0; n < grainCount; n++) {
      const across = (n / grainCount) * 1.85 - 0.92;
      const phase = rng() * 6.28;
      const start = rng() * 0.13,
        finish = 0.72 + rng() * 0.28;
      const line: Point[] = [];
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        if (t < start || t > finish) continue;
        const angle = tangent(branch, t);
        const swirl =
          Math.sin(t * 9 + phase) * 0.12 + Math.sin(t * 23 + phase) * 0.035;
        const d = radii[i] * Math.max(-0.97, Math.min(0.97, across + swirl));
        line.push({
          x: center[i].x - Math.sin(angle) * d,
          y: center[i].y + Math.cos(angle) * d,
        });
      }
      grain.push(line);
    }
    wood.push({
      id: branch.id,
      center,
      outline: [...left, ...right.reverse()],
      radii,
      grain,
      deadwood: branch.wood === "deadwood",
      radius: branch.radius,
      trunk: branch.role === "trunk",
    });
    if (branch.wired) {
      const points = center.map((p, i) => {
        const t = i / count,
          angle = tangent(branch, t);
        const d =
          Math.sin(t * Math.PI * Math.max(8, branch.length / 6)) *
          (radii[i] + 0.6);
        return { x: p.x - Math.sin(angle) * d, y: p.y + Math.cos(angle) * d };
      });
      wires.push({ id: branch.id, points });
    }
    if (branch.foliage <= 0) continue;
    const leaves = randomFrom(`${tree.id}:${branch.id}:needles`);
    for (let i = 0; i < 28; i++) {
      const t = 0.36 + leaves() * 0.64;
      const side = leaves() > 0.5 ? 1 : -1;
      const angle = tangent(branch, t) + side * (0.4 + leaves() * 1.35);
      const length = 4 + leaves() * 7.5;
      const tone = leaves();
      const visibility = leaves();
      if (visibility > branch.foliage) continue;
      sprays.push({
        id: `${branch.id}:spray-${i}`,
        branchId: branch.id,
        origin: branchPoint(branch, t),
        angle,
        length,
        tone,
      });
    }
  }
  const trunk = wood.filter((w) => w.trunk);
  if (trunk.length > 1) {
    const center = trunk.flatMap((w, i) => (i ? w.center.slice(1) : w.center));
    const radii = trunk.flatMap((w, i) => (i ? w.radii.slice(1) : w.radii));
    const left = trunk.flatMap((w, i) =>
      w.outline.slice(i ? 1 : 0, w.outline.length / 2),
    );
    const right = trunk.flatMap((w, i) =>
      [...w.outline.slice(w.outline.length / 2)].reverse().slice(i ? 1 : 0),
    );
    const grain = Array.from({ length: 43 }, (_, n) =>
      center.map((p, i) => {
        const before = center[Math.max(0, i - 1)],
          after = center[Math.min(center.length - 1, i + 1)];
        const angle = Math.atan2(after.y - before.y, after.x - before.x);
        const t = i / center.length;
        const across = n / 22 - 0.96;
        const knot = Math.sin(t * 19 + n * 0.4) * Math.sin(t * 7) * 0.14;
        const d = radii[i] * Math.max(-0.97, Math.min(0.97, across + knot));
        return { x: p.x - Math.sin(angle) * d, y: p.y + Math.cos(angle) * d };
      }),
    );
    wood.splice(
      0,
      wood.length,
      {
        ...trunk[0],
        center,
        radii,
        outline: [...left, ...right.reverse()],
        grain,
      },
      ...wood.filter((w) => !w.trunk),
    );
  }
  return { wood, sprays, wires };
}

export function branchTargets(
  tree: BonsaiTree,
  selected: string,
  fine: boolean,
): ResolvedBranch[] {
  const all = resolveGardenTree(tree);
  const majors = all.filter((b) =>
    (majorBranches as readonly string[]).includes(b.id),
  );
  if (!fine) return majors;
  const branch = all.find((b) => b.id === selected);
  if (!branch) return majors;
  const children = all.filter(
    (b) => b.parentId === selected && b.role === "shoot",
  );
  if (children.length) return children;
  return all.filter(
    (b) => b.parentId === branch.parentId && b.role === "shoot",
  );
}

export function treeDrawingBounds(drawing: TreeDrawing) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  const include = (p: Point, radius = 0) => {
    minX = Math.min(minX, p.x - radius);
    minY = Math.min(minY, p.y - radius);
    maxX = Math.max(maxX, p.x + radius);
    maxY = Math.max(maxY, p.y + radius);
  };
  for (const wood of drawing.wood) for (const p of wood.outline) include(p);
  for (const spray of drawing.sprays) include(spray.origin, spray.length * 2);
  for (const wire of drawing.wires) for (const p of wire.points) include(p, 2);
  if (!Number.isFinite(minX)) return { x: 0, y: 0, width: 1, height: 1 };
  const x = Math.floor(minX) - 3,
    y = Math.floor(minY) - 3;
  return {
    x,
    y,
    width: Math.ceil(maxX) - x + 3,
    height: Math.ceil(maxY) - y + 3,
  };
}

export function branchFocus(tree: BonsaiTree, selected: string) {
  const resolved = resolveGardenTree(tree);
  const branch = resolved.find((b) => b.id === selected);
  if (!branch) return { x: 916, y: 530, extent: 340 };
  const ids = new Set([selected]);
  let previous = 0;
  while (ids.size !== previous) {
    previous = ids.size;
    for (const b of resolved)
      if (b.parentId && ids.has(b.parentId)) ids.add(b.id);
  }
  const tips = resolved.filter((b) => ids.has(b.id)).map((b) => b.end);
  const minX = Math.min(...tips.map((p) => p.x)),
    maxX = Math.max(...tips.map((p) => p.x));
  const minY = Math.min(...tips.map((p) => p.y)),
    maxY = Math.max(...tips.map((p) => p.y));
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
    extent: Math.max(60, maxX - minX, maxY - minY) + 42,
  };
}

export function layoutBranchTargets(
  branches: readonly ResolvedBranch[],
  scale: number,
  fine: boolean,
) {
  const targets = branches.map((branch) => ({
    branch,
    x: branch.end.x,
    y: branch.end.y,
  }));
  if (!fine) return targets;
  const spacing = 46 / Math.max(0.1, scale);
  for (let step = 0; step < 48; step++)
    for (let i = 0; i < targets.length; i++)
      for (let j = i + 1; j < targets.length; j++) {
        const a = targets[i],
          b = targets[j];
        const dx = b.x - a.x,
          dy = b.y - a.y,
          distance = Math.hypot(dx, dy);
        if (distance >= spacing) continue;
        const angle = distance < 1e-8 ? (i + j) * 2.4 : Math.atan2(dy, dx);
        const push = (spacing - distance) / 2;
        const x = Math.cos(angle) * push,
          y = Math.sin(angle) * push;
        a.x -= x;
        a.y -= y;
        b.x += x;
        b.y += y;
      }
  return targets;
}
