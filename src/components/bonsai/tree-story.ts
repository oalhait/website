import { applyTreeCommand, createTree } from "./tree-model.ts";
import type { BonsaiTree, TreeBranch, TreeCommand } from "./tree-model.ts";

const branch = (
  id: string,
  name: string,
  parentId: string | null,
  attachment: number,
  angle: number,
  length: number,
  radius: number,
  foliage: number,
  bend = 0,
): TreeBranch => ({
  id,
  name,
  parentId,
  attachment,
  angle,
  length,
  radius,
  foliage,
  bend,
  wired: false,
});
export const nurseryTree = createTree({
  version: 1,
  id: "omar-juniper-study",
  species: "juniper",
  age: 3,
  pot: "pale-green-diamond",
  branches: [
    branch("trunk", "Trunk", null, 0, -12, 165, 15, 0, 32),
    branch("leader", "Upper trunk", "trunk", 1, -24, 126, 9, 0.15, -20),
    branch("crown", "Crown", "leader", 0.96, 15, 90, 5, 0.9, 20),
    branch("left-pad", "Left canopy", "trunk", 0.91, -60, 132, 6, 0.85, -5),
    branch("left-tip", "Left outer tips", "left-pad", 0.83, 22, 56, 3, 0.65),
    branch("right-pad", "Right canopy", "leader", 0.45, 72, 141, 6, 0.95, 8),
    branch("right-tip", "Right outer tips", "right-pad", 0.82, -30, 62, 3, 0.7),
    branch("upper-left", "Upper left canopy", "leader", 0.84, -63, 93, 4, 0.8),
    branch("upper-right", "Upper right canopy", "crown", 0.48, 60, 75, 3, 0.8),
    branch("low-left", "Low left shoot", "trunk", 0.43, -53, 137, 5, 0.9),
    branch("low-left-tip", "Low left tips", "low-left", 0.7, 28, 71, 2.5, 0.7),
    branch("low-right", "Low right shoot", "trunk", 0.54, 64, 141, 5, 0.95),
    branch("crossing", "Crossing shoot", "leader", 0.33, -28, 110, 3, 0.9),
  ],
});

function apply(tree: BonsaiTree, commands: TreeCommand[]): BonsaiTree {
  return commands.reduce((current, command) => {
    const result = applyTreeCommand(current, command);
    if (!result.ok) throw new Error(result.error);
    return result.tree;
  }, tree);
}
const opened = apply(nurseryTree, [
  { type: "prune", branchId: "low-left" },
  { type: "prune", branchId: "low-right" },
  { type: "prune", branchId: "crossing" },
  ...["left-pad", "right-pad", "crown", "upper-left", "upper-right"].map(
    (branchId) => ({ type: "trim" as const, branchId, amount: 0.35 }),
  ),
]);
const shaped = apply(
  opened,
  ["left-pad", "right-pad", "leader"].flatMap((branchId, i): TreeCommand[] => [
    { type: "wire", branchId },
    { type: "bend", branchId, degrees: [-38, 45, -36][i] },
  ]),
);
const grown = apply(shaped, [{ type: "grow", years: 3 }]);
const present = apply(
  grown,
  grown.branches
    .filter((b) => b.wired)
    .map((b) => ({ type: "unwire", branchId: b.id })),
);
export type StoryFrame = Readonly<{
  at: number;
  title: string;
  detail: string;
  tree: BonsaiTree;
  distance: number;
  garden: number;
}>;
export const storyFrames: readonly StoryFrame[] = [
  {
    at: 0,
    title: "The tree today",
    detail: "Scroll to move back to its beginnings.",
    tree: present,
    distance: 0.83,
    garden: 1,
  },
  {
    at: 0.18,
    title: "Before shaping",
    detail: "The same trunk, hidden inside an unshaped juniper.",
    tree: nurseryTree,
    distance: 1,
    garden: 0,
  },
  {
    at: 0.38,
    title: "Open the structure",
    detail: "Remove low and crossing shoots. Leave room between the branches.",
    tree: opened,
    distance: 1,
    garden: 0,
  },
  {
    at: 0.58,
    title: "Give it direction",
    detail:
      "Wire follows a branch; bending carries its smaller branches with it.",
    tree: shaped,
    distance: 1,
    garden: 0,
  },
  {
    at: 0.8,
    title: "Allow time",
    detail: "The trunk thickens and the remaining foliage fills out.",
    tree: grown,
    distance: 0.94,
    garden: 0.35,
  },
  {
    at: 1,
    title: "Return to the garden",
    detail: "The wire is removed. The shape holds; care continues.",
    tree: present,
    distance: 0.83,
    garden: 1,
  },
];
export type StorySample = StoryFrame & {
  progress: number;
  sourceTree: BonsaiTree;
  transition: number;
};
export function sampleStory(value: number): StorySample {
  const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const right = storyFrames.findIndex((f) => f.at > progress);
  const from =
    storyFrames[right === -1 ? storyFrames.length - 1 : Math.max(0, right - 1)];
  const to = storyFrames[right === -1 ? storyFrames.length - 1 : right];
  const linear = from === to ? 0 : (progress - from.at) / (to.at - from.at);
  const t = linear * linear * (3 - 2 * linear);
  const lerp = (a: number, b: number) => a + (b - a) * t;
  const before = new Map(from.tree.branches.map((b) => [b.id, b]));
  const branches = to.tree.branches.map((b) => {
    const old = before.get(b.id);
    if (!old)
      return {
        ...b,
        foliage: b.foliage * t,
        radius: b.radius * Math.max(0.01, t),
      };
    return {
      ...b,
      bend: lerp(old.bend, b.bend),
      radius: lerp(old.radius, b.radius),
      foliage: lerp(old.foliage, b.foliage),
      wired: t < 0.5 ? old.wired : b.wired,
    };
  });
  const exact = linear === 0;
  return {
    ...from,
    tree: exact
      ? from.tree
      : { ...to.tree, age: lerp(from.tree.age, to.tree.age), branches },
    distance: lerp(from.distance, to.distance),
    garden: lerp(from.garden, to.garden),
    progress,
    sourceTree: from.tree,
    transition: t,
  };
}
export function scrollProgress(
  top: number,
  height: number,
  viewportHeight: number,
): number {
  return height <= viewportHeight
    ? 0
    : Math.min(1, Math.max(0, -top / (height - viewportHeight)));
}
