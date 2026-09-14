import { createTree } from "./tree-model.ts";
import type { BonsaiTree, TreeBranch } from "./tree-model.ts";

export function editPlaygroundBranch(
  tree: BonsaiTree,
  id: string,
  changes: Partial<
    Pick<
      TreeBranch,
      | "length"
      | "radius"
      | "angle"
      | "attachment"
      | "foliage"
      | "profile"
      | "foliageProfile"
      | "wood"
    >
  >,
) {
  if (!tree.branches.some((branch) => branch.id === id))
    throw new Error("Choose a branch on this tree.");
  return createTree({
    ...tree,
    branches: tree.branches.map((branch) =>
      branch.id === id ? { ...branch, ...changes } : branch,
    ),
  });
}

export function addPlaygroundBranch(tree: BonsaiTree, parentId: string) {
  const parent = tree.branches.find((branch) => branch.id === parentId);
  if (!parent) throw new Error("Choose a parent branch first.");
  let index = 1;
  while (tree.branches.some((branch) => branch.id === `shoot-${index}`))
    index++;
  return createTree({
    ...tree,
    branches: [
      ...tree.branches,
      {
        id: `shoot-${index}`,
        name: `New shoot ${index}`,
        parentId,
        attachment: 0.7,
        angle: -35,
        length: Math.max(8, parent.length * 0.35),
        radius: parent.radius * 0.45,
        bend: 0,
        foliage: 0.8,
        wired: false,
        role: "shoot",
        wood: "living",
        profile: [
          { x: 0, y: 0 },
          { x: 0.3, y: 0.05 },
          { x: 0.65, y: -0.08 },
          { x: 1, y: 0 },
        ],
        foliageProfile: [
          {
            at: 0.65,
            angle: -20,
            length: 10,
            shape: "open",
            leafForm: "awl",
            light: 0.5,
          },
          {
            at: 0.95,
            angle: 15,
            length: 12,
            shape: "crest",
            leafForm: "awl",
            light: 0.6,
          },
        ],
      },
    ],
  });
}

export function exportSpecimen(tree: BonsaiTree) {
  return JSON.stringify(createTree(tree), null, 2);
}

export function importSpecimen(text: string): BonsaiTree {
  if (text.length > 1_000_000)
    throw new Error("Choose a tree JSON file smaller than 1 MB.");
  const input = JSON.parse(text);
  if (
    !input ||
    typeof input.id !== "string" ||
    !Array.isArray(input.branches) ||
    input.branches.some(
      (branch: TreeBranch) =>
        !branch ||
        typeof branch.id !== "string" ||
        typeof branch.name !== "string" ||
        (branch.parentId !== null && typeof branch.parentId !== "string"),
    )
  ) {
    throw new Error("This file does not contain a valid tree object.");
  }
  return createTree(input);
}

export type TreeHistory = {
  past: BonsaiTree[];
  present: BonsaiTree;
  future: BonsaiTree[];
};
export function historyReducer(
  state: TreeHistory,
  action: { type: "replace"; tree: BonsaiTree } | { type: "undo" | "redo" },
): TreeHistory {
  if (action.type === "replace")
    return {
      past: [...state.past.slice(-49), state.present],
      present: action.tree,
      future: [],
    };
  if (action.type === "undo" && state.past.length)
    return {
      past: state.past.slice(0, -1),
      present: state.past.at(-1)!,
      future: [state.present, ...state.future],
    };
  if (action.type === "redo" && state.future.length)
    return {
      past: [...state.past, state.present],
      present: state.future[0],
      future: state.future.slice(1),
    };
  return state;
}
