import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createGardenTree } from "./procedural-tree.ts";
import {
  addPlaygroundBranch,
  editPlaygroundBranch,
  exportSpecimen,
  importSpecimen,
  historyReducer,
} from "./playground-model.ts";

const tree = createGardenTree();
describe("tree playground", () => {
  it("edits a branch without changing the source or its siblings", () => {
    const next = editPlaygroundBranch(tree, "low-left", {
      length: 100,
      attachment: 0.6,
    });
    assert.equal(next.branches.find((b) => b.id === "low-left")?.length, 100);
    assert.notEqual(
      tree.branches.find((b) => b.id === "low-left")?.length,
      100,
    );
    assert.deepEqual(
      next.branches.find((b) => b.id === "crown"),
      tree.branches.find((b) => b.id === "crown"),
    );
    assert.throws(() => editPlaygroundBranch(tree, "low-left", { radius: -1 }));
    assert.throws(() => editPlaygroundBranch(tree, "missing", { radius: 2 }));
  });
  it("adds distinct connected shoots with taper and foliage", () => {
    const first = addPlaygroundBranch(tree, "low-left");
    const second = addPlaygroundBranch(first, "low-left");
    const added = second.branches.slice(-2);
    assert.notEqual(added[0].id, added[1].id);
    assert.ok(
      added.every(
        (b) => b.parentId === "low-left" && b.radius < 5.5 && b.foliage > 0,
      ),
    );
    const thin = editPlaygroundBranch(tree, "low-left", { radius: 0.1 });
    assert.ok(
      addPlaygroundBranch(thin, "low-left").branches.at(-1)!.radius < 0.1,
    );
    assert.equal(tree.branches.length + 2, second.branches.length);
    assert.throws(() => addPlaygroundBranch(tree, "missing"));
  });
  it("round trips the complete edited tree and rejects invalid files", () => {
    const edited = editPlaygroundBranch(tree, "low-left", { angle: 25 });
    assert.deepEqual(importSpecimen(exportSpecimen(edited)), edited);
    for (const invalid of [
      "null",
      "{}",
      "[]",
      "not json",
      JSON.stringify({ ...tree, branches: [] }),
    ]) {
      assert.throws(() => importSpecimen(invalid));
    }
  });
  it("supports undo and redo across edits and generation and clears stale redo", () => {
    const initial = { past: [], present: tree, future: [] };
    const other = createGardenTree({ seed: 99 });
    const edited = historyReducer(initial, { type: "replace", tree: other });
    const undone = historyReducer(edited, { type: "undo" });
    assert.deepEqual(undone.present, tree);
    assert.deepEqual(historyReducer(undone, { type: "redo" }).present, other);
    assert.equal(
      historyReducer(undone, { type: "replace", tree }).future.length,
      0,
    );
  });
});
