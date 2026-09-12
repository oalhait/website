import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTreeCommand, createTree } from "./tree-model.ts";
import {
  gardenTree,
  paintedBranches,
  paintedBranchPose,
  gardenCamera,
  coilPath,
} from "./painted-tree.ts";
import { sceneTransform } from "../garden/scene-space.mjs";

test("the painted tree binds stable branch IDs to the existing garden artwork", () => {
  assert.deepEqual(createTree(gardenTree), gardenTree);
  assert.equal(gardenTree.pot, "weathered-oval");
  for (const part of paintedBranches) {
    assert.ok(gardenTree.branches.some((b) => b.id === part.branchId));
    assert.deepEqual(paintedBranchPose(gardenTree, part.branchId), {
      visible: true,
      angle: 0,
      scale: 1,
      changed: false,
    });
    assert.ok(part.pivot.x > 700 && part.pivot.x < 1100);
    assert.ok(part.pivot.y > 370 && part.pivot.y < 640);
  }
});

test("care commands move or remove the original painted limb without replacing other limbs", () => {
  const wire = applyTreeCommand(gardenTree, {
    type: "wire",
    branchId: "low-left",
  });
  assert.ok(wire.ok);
  assert.equal(paintedBranchPose(wire.tree, "low-left").changed, false);
  const bent = applyTreeCommand(wire.tree, {
    type: "bend",
    branchId: "low-left",
    degrees: 12,
  });
  assert.ok(bent.ok);
  assert.equal(paintedBranchPose(bent.tree, "low-left").angle, 12);
  assert.equal(paintedBranchPose(bent.tree, "crown").changed, false);
  const cut = applyTreeCommand(bent.tree, {
    type: "prune",
    branchId: "low-left",
  });
  assert.ok(cut.ok);
  assert.equal(paintedBranchPose(cut.tree, "low-left").visible, false);
  assert.deepEqual(paintedBranchPose(gardenTree, "low-left"), {
    visible: true,
    angle: 0,
    scale: 1,
    changed: false,
  });
});

test("trimming reduces painted foliage and growth stays bounded", () => {
  const result = applyTreeCommand(gardenTree, {
    type: "trim",
    branchId: "right-pad",
    amount: 0.25,
  });
  assert.ok(result.ok);
  assert.ok(paintedBranchPose(result.tree, "right-pad").scale < 1);
  assert.ok(paintedBranchPose(result.tree, "right-pad").scale >= 0.72);
});

test("scroll starts at the approved crop, reverses exactly and preserves full background coverage", () => {
  for (const [width, height] of [
    [1440, 1000],
    [1280, 720],
    [390, 844],
    [320, 568],
  ]) {
    assert.deepEqual(
      gardenCamera(width, height, 0),
      sceneTransform(width, height),
    );
    const midway = gardenCamera(width, height, 0.5);
    gardenCamera(width, height, 1);
    assert.deepEqual(gardenCamera(width, height, 0.5), midway);
    const focus = gardenCamera(width, height, 1);
    assert.ok(focus.x <= 0 && focus.y <= 0);
    assert.ok(focus.x + 1672 * focus.scale >= width - 1e-8);
    assert.ok(focus.y + 941 * focus.scale >= height - 1e-8);
    assert.deepEqual(
      gardenCamera(width, height, -1),
      gardenCamera(width, height, 0),
    );
    assert.deepEqual(gardenCamera(width, height, 2), focus);
  }
});

test("wire follows the authored branch and serializes stable finite coordinates", () => {
  const branch = paintedBranches[0];
  assert.equal(coilPath(branch), coilPath(branch));
  assert.match(coilPath(branch), /^M/);
  assert.ok(!/NaN|Infinity/.test(coilPath(branch)));
});

test("touch targets follow the same pivot, rotation and scale as their painted branch", async () => {
  const { paintedBranchTarget } = await import("./painted-tree.ts");
  const part = paintedBranches[0];
  assert.deepEqual(paintedBranchTarget(part, { angle: 0, scale: 1 }), part.tip);
  assert.deepEqual(
    paintedBranchTarget(
      { ...part, tip: part.pivot },
      { angle: 18, scale: 0.8 },
    ),
    part.pivot,
  );
  const target = paintedBranchTarget(part, { angle: 90, scale: 1 });
  assert.ok(
    Math.abs(target.x - (part.pivot.x - (part.tip.y - part.pivot.y))) < 1e-8,
  );
  assert.ok(
    Math.abs(target.y - (part.pivot.y + (part.tip.x - part.pivot.x))) < 1e-8,
  );
});
