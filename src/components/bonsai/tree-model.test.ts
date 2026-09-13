import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTreeCommand, createTree, resolveBranches } from "./tree-model.ts";
import {
  nurseryTree,
  storyFrames,
  sampleStory,
  scrollProgress,
} from "./tree-story.ts";

test("accepts a serializable tree and rejects duplicate IDs, missing parents, cycles and nonfinite geometry", () => {
  assert.deepEqual(
    createTree(JSON.parse(JSON.stringify(nurseryTree))),
    nurseryTree,
  );
  const first = nurseryTree.branches[0];
  assert.throws(() =>
    createTree({ ...nurseryTree, branches: [...nurseryTree.branches, first] }),
  );
  assert.throws(() =>
    createTree({
      ...nurseryTree,
      branches: [first, { ...first, id: "bad", parentId: "missing" }],
    }),
  );
  assert.throws(() =>
    createTree({
      ...nurseryTree,
      branches: [first, { ...first, id: "loop", parentId: "loop" }],
    }),
  );
  assert.throws(() =>
    createTree({ ...nurseryTree, branches: [{ ...first, length: NaN }] }),
  );
});

test("pruning removes the selected branch and descendants without changing the source or other branches", () => {
  const before = structuredClone(nurseryTree);
  const result = applyTreeCommand(nurseryTree, {
    type: "prune",
    branchId: "low-left",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.ok(
    !result.tree.branches.some(
      (b) => b.id === "low-left" || b.parentId === "low-left",
    ),
  );
  assert.ok(result.tree.branches.some((b) => b.id === "right-pad"));
  assert.deepEqual(nurseryTree, before);
  assert.equal(
    applyTreeCommand(nurseryTree, { type: "prune", branchId: "trunk" }).ok,
    false,
  );
  assert.equal(
    applyTreeCommand(result.tree, { type: "prune", branchId: "low-left" }).ok,
    false,
  );
});

test("bending requires wire and removing wire preserves the authored shape", () => {
  assert.equal(
    applyTreeCommand(nurseryTree, {
      type: "bend",
      branchId: "right-pad",
      degrees: 25,
    }).ok,
    false,
  );
  const wired = applyTreeCommand(nurseryTree, {
    type: "wire",
    branchId: "right-pad",
  });
  assert.ok(wired.ok);
  const bent = applyTreeCommand(wired.tree, {
    type: "bend",
    branchId: "right-pad",
    degrees: 25,
  });
  assert.ok(bent.ok);
  const released = applyTreeCommand(bent.tree, {
    type: "unwire",
    branchId: "right-pad",
  });
  assert.ok(released.ok);
  assert.equal(
    released.tree.branches.find((b) => b.id === "right-pad")?.bend,
    25,
  );
  assert.equal(
    released.tree.branches.find((b) => b.id === "right-pad")?.wired,
    false,
  );
  assert.equal(
    applyTreeCommand(wired.tree, {
      type: "bend",
      branchId: "right-pad",
      degrees: Infinity,
    }).ok,
    false,
  );
});

test("trimming is bounded and growth never resurrects a pruned branch", () => {
  const pruned = applyTreeCommand(nurseryTree, {
    type: "prune",
    branchId: "low-left",
  });
  assert.ok(pruned.ok);
  const grown = applyTreeCommand(pruned.tree, { type: "grow", years: 2 });
  assert.ok(grown.ok);
  assert.equal(grown.tree.age, nurseryTree.age + 2);
  assert.ok(!grown.tree.branches.some((b) => b.id === "low-left"));
  assert.equal(
    applyTreeCommand(nurseryTree, {
      type: "trim",
      branchId: "right-pad",
      amount: 2,
    }).ok,
    false,
  );
  assert.equal(
    applyTreeCommand(nurseryTree, { type: "grow", years: -1 }).ok,
    false,
  );
});

test("child attachments follow their parent when wired and are independent of array ordering", () => {
  const before = resolveBranches(nurseryTree);
  const wired = applyTreeCommand(nurseryTree, {
    type: "wire",
    branchId: "trunk",
  });
  assert.ok(wired.ok);
  const bent = applyTreeCommand(wired.tree, {
    type: "bend",
    branchId: "trunk",
    degrees: 35,
  });
  assert.ok(bent.ok);
  const after = resolveBranches(bent.tree);
  assert.notDeepEqual(
    before.find((b) => b.id === "right-pad")?.start,
    after.find((b) => b.id === "right-pad")?.start,
  );
  assert.deepEqual(
    resolveBranches({
      ...bent.tree,
      branches: [...bent.tree.branches].reverse(),
    }).sort((a, b) => a.id.localeCompare(b.id)),
    [...after].sort((a, b) => a.id.localeCompare(b.id)),
  );
});

test("scroll sampling is reversible, keeps tree identity, and clamps outside its range", () => {
  const saved = sampleStory(0.44);
  sampleStory(0.93);
  assert.deepEqual(sampleStory(0.44), saved);
  assert.equal(sampleStory(0).tree.id, sampleStory(1).tree.id);
  assert.deepEqual(sampleStory(-1), sampleStory(0));
  assert.deepEqual(sampleStory(2), sampleStory(1));
  for (const frame of storyFrames)
    assert.deepEqual(sampleStory(frame.at).tree, frame.tree);
  assert.equal(scrollProgress(-500, 2000, 1000), 0.5);
  assert.equal(scrollProgress(0, 500, 1000), 0);
  assert.equal(scrollProgress(-9999, 2000, 1000), 1);
});

test("drawing coordinates hide engine-level floating point differences during hydration", async () => {
  const { drawingNumber } = await import("./tree-model.ts");
  assert.equal(
    drawingNumber(18.92717029652712),
    drawingNumber(18.927170296527123),
  );
  assert.equal(drawingNumber(308.09254924025754), "308.093");
});

test("trimming a bare trunk cannot create foliage", () => {
  const result = applyTreeCommand(nurseryTree, {
    type: "trim",
    branchId: "trunk",
    amount: 0.5,
  });
  assert.ok(result.ok);
  assert.equal(result.tree.branches[0].foliage, 0);
});

test("completed pruning frames do not retain departing branches", () => {
  const opened = sampleStory(0.38);
  assert.deepEqual(opened.sourceTree, opened.tree);
});

test("trimming sparse foliage never increases its fullness", () => {
  const sparse = createTree({
    ...nurseryTree,
    branches: nurseryTree.branches.map((b) =>
      b.id === "right-pad" ? { ...b, foliage: 0.03 } : b,
    ),
  });
  const result = applyTreeCommand(sparse, {
    type: "trim",
    branchId: "right-pad",
    amount: 0.5,
  });
  assert.ok(result.ok);
  assert.ok(
    result.tree.branches.find((b) => b.id === "right-pad")!.foliage <= 0.03,
  );
});

test("authored foliage clusters are validated and copied with their branch", () => {
  const input = {
    ...nurseryTree,
    branches: nurseryTree.branches.map((b, i) =>
      i
        ? b
        : {
            ...b,
            foliageProfile: [
              {
                at: 0.9,
                angle: -45,
                length: 12,
                shape: "crest" as const,
                leafForm: "awl" as const,
                light: 0.6,
              },
            ],
          },
    ),
  };
  const tree = createTree(input);
  assert.deepEqual(
    tree.branches[0].foliageProfile,
    input.branches[0].foliageProfile,
  );
  assert.notEqual(
    tree.branches[0].foliageProfile,
    input.branches[0].foliageProfile,
  );
  assert.notEqual(
    tree.branches[0].foliageProfile![0],
    input.branches[0].foliageProfile![0],
  );
  for (const change of [
    { at: 1.1 },
    { angle: Infinity },
    { length: 0 },
    { length: 45 },
    { shape: "unknown" },
    { leafForm: "unknown" },
    { light: -1 },
  ]) {
    assert.throws(() =>
      createTree({
        ...input,
        branches: input.branches.map((b, i) =>
          i
            ? b
            : {
                ...b,
                foliageProfile: [
                  { ...b.foliageProfile![0], ...change } as never,
                ],
              },
        ),
      }),
    );
  }
});
