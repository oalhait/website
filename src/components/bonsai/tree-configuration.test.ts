import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyTreeCommand,
  branchPoint,
  createTree,
  resolveBranches,
} from "./tree-model.ts";
import {
  createGardenTree,
  buildTreeDrawing,
  resolveGardenTree,
} from "./procedural-tree.ts";
import { defaultTreeConfiguration } from "./tree-configuration.ts";

test("authored profiles retain their knots and carry attached branches when reshaped", () => {
  const tree = createGardenTree();
  const trunk = tree.branches.find((b) => b.id === "trunk")!;
  assert.ok(trunk.profile && trunk.profile.length > 2);
  const edited = applyTreeCommand(tree, {
    type: "reshape",
    branchId: "low-left",
    changes: { length: 120, radius: 7 },
  });
  assert.ok(edited.ok);
  const before = resolveBranches(tree),
    after = resolveBranches(edited.tree);
  assert.notDeepEqual(
    before.find((b) => b.id === "low-left/1")!.start,
    after.find((b) => b.id === "low-left/1")!.start,
  );
  for (const b of after)
    if (b.parentId) {
      const point = branchPoint(
        after.find((p) => p.id === b.parentId)!,
        b.attachment,
      );
      assert.ok(Math.hypot(point.x - b.start.x, point.y - b.start.y) < 1e-8);
    }
});

test("configuration changes rendering without restoring pruned branches or mutating a snapshot", () => {
  const tree = createGardenTree();
  const cut = applyTreeCommand(tree, { type: "prune", branchId: "low-left/1" });
  assert.ok(cut.ok);
  const configured = applyTreeCommand(cut.tree, {
    type: "configure",
    changes: { height: 1.1, spread: 1.15, trunkWidth: 1.3, fullness: 0.6 },
  });
  assert.ok(configured.ok);
  assert.ok(!configured.tree.branches.some((b) => b.id === "low-left/1"));
  assert.equal(tree.configuration, undefined);
  assert.notDeepEqual(
    resolveGardenTree(configured.tree),
    resolveGardenTree(cut.tree),
  );
  assert.ok(
    buildTreeDrawing(configured.tree).sprays.length <
      buildTreeDrawing(cut.tree).sprays.length,
  );
  assert.deepEqual(configured.tree.branches, cut.tree.branches);
});

test("configuration and branch edits reject invalid values atomically", () => {
  const tree = createGardenTree();
  for (const changes of [
    { height: NaN },
    { spread: 9 },
    { barkTexture: -1 },
    { foliageColor: "red" },
  ])
    assert.equal(
      applyTreeCommand(tree, { type: "configure", changes }).ok,
      false,
    );
  assert.equal(
    applyTreeCommand(tree, {
      type: "reshape",
      branchId: "low-left",
      changes: { length: 0 },
    }).ok,
    false,
  );
  assert.equal(
    applyTreeCommand(tree, {
      type: "reshape",
      branchId: "missing",
      changes: { radius: 4 },
    }).ok,
    false,
  );
  assert.deepEqual(
    createTree({ ...tree, configuration: defaultTreeConfiguration })
      .configuration,
    defaultTreeConfiguration,
  );
});

test("profiles are copied and invalid or unanchored profiles are rejected", () => {
  const tree = createGardenTree();
  const copy = createTree(tree);
  assert.notEqual(copy.branches[0].profile, tree.branches[0].profile);
  assert.throws(() =>
    createTree({
      ...tree,
      branches: tree.branches.map((b, i) =>
        i
          ? b
          : {
              ...b,
              profile: [
                { x: 1, y: 1 },
                { x: 2, y: 2 },
              ],
            },
      ),
    }),
  );
});

test("every tree form has connected editable geometry and a distinct silhouette", () => {
  const forms = ["reference", "upright", "windswept", "cascade"] as const;
  const endings = [];
  for (const form of forms) {
    const tree = createGardenTree({ form });
    assert.equal(tree.form, form);
    assert.deepEqual(createTree(tree), tree);
    assert.ok(!/NaN|Infinity/.test(JSON.stringify(buildTreeDrawing(tree))));
    endings.push(resolveGardenTree(tree).find((b) => b.id === "crown")!.end);
  }
  assert.equal(new Set(endings.map((p) => JSON.stringify(p))).size, 4);
});
