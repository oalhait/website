import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJuniperStudy, juniperStudies } from "./juniper-studies.ts";
import { createTree, applyTreeCommand } from "./tree-model.ts";
import { buildTreeDrawing, treeDrawingBounds } from "./procedural-tree.ts";
import { exportSpecimen, importSpecimen } from "./playground-model.ts";

describe("five juniper studies", () => {
  it("creates five distinct editable trees with their own topology and silhouettes", () => {
    assert.equal(juniperStudies.length, 5);
    const trees = juniperStudies.map((study) => createJuniperStudy(study.id));
    assert.equal(
      new Set(
        trees.map((tree) =>
          JSON.stringify(
            tree.branches.map((b) => [b.parentId, b.length, b.angle]),
          ),
        ),
      ).size,
      5,
    );
    for (const tree of trees) {
      assert.doesNotThrow(() => createTree(tree));
      assert.ok(tree.branches.length > 70 && tree.branches.length <= 256);
      assert.ok(
        tree.branches.every((branch) => !branch.wired && branch.bend === 0),
      );
      const drawing = buildTreeDrawing(tree);
      assert.ok(drawing.sprays.length > 150);
      assert.ok(drawing.sprays.every((spray) => spray.shape && spray.leafForm));
      const bounds = treeDrawingBounds(drawing);
      assert.ok(
        bounds.width > 100 &&
          bounds.width < 700 &&
          bounds.height > 150 &&
          bounds.height < 750,
      );
      assert.deepEqual(importSpecimen(exportSpecimen(tree)), tree);
      const branch = tree.branches.find((b) => b.role === "limb")!;
      const pruned = applyTreeCommand(tree, {
        type: "prune",
        branchId: branch.id,
      });
      assert.ok(
        pruned.ok && pruned.tree.branches.length < tree.branches.length,
      );
    }
  });
  it("repeats a seed exactly and varies shoots without changing the chosen silhouette", () => {
    for (const study of juniperStudies) {
      const a = createJuniperStudy(study.id, 17),
        b = createJuniperStudy(study.id, 18);
      assert.deepEqual(a, createJuniperStudy(study.id, 17));
      assert.notDeepEqual(a.branches, b.branches);
      assert.deepEqual(
        a.branches.filter((b) => b.role === "trunk"),
        b.branches.filter((b) => b.role === "trunk"),
      );
    }
  });
  it("rejects unknown studies and invalid seeds", () => {
    assert.throws(() => createJuniperStudy("missing"));
    for (const seed of [NaN, Infinity, 0.5])
      assert.throws(() => createJuniperStudy("upright", seed));
  });
});
