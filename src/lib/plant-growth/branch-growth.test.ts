import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGrowingBranch,
  growBranch,
  branchGrowthDrawing,
  branchGrowthRules,
} from "./branch-growth.ts";

test("a single shoot develops reproducibly through batching and JSON resumption", () => {
  const start = createGrowingBranch(1);
  assert.equal(start.axes.length, 1);
  assert.equal(start.buds.length, 0);
  const grown = growBranch(start, 160);
  assert.deepEqual(grown, growBranch(growBranch(start, 60), 100));
  assert.deepEqual(
    grown,
    growBranch(JSON.parse(JSON.stringify(growBranch(start, 80))), 80),
  );
  assert.notDeepEqual(grown, growBranch(createGrowingBranch(2), 160));
  assert.equal(start.axes[0].nodes.length, 2);
  assert.ok(grown.axes.length > 40);
});

test("new shoots originate at existing nodes and every activation is recorded once", () => {
  const grown = growBranch(createGrowingBranch(3), 160);
  for (const axis of grown.axes) {
    if (!axis.parentId) continue;
    const parent = grown.axes.find((a) => a.id === axis.parentId)!;
    const bud = grown.buds.find((b) => b.id === axis.originBudId)!;
    assert.deepEqual(
      axis.nodes[0].position,
      parent.nodes[axis.parentNode].position,
    );
    assert.ok(parent.nodes[axis.parentNode].bornStep < axis.bornStep);
    assert.equal(bud.state, "spent");
    assert.equal(
      grown.events.filter(
        (e) => e.organId === axis.id && e.kind === "shoot-started",
      ).length,
      1,
    );
  }
  for (const bud of grown.buds.filter((b) => b.state !== "waiting"))
    assert.equal(
      grown.events.filter(
        (e) =>
          e.organId === bud.id &&
          (e.kind === "bud-released" || e.kind === "bud-suppressed"),
      ).length,
      1,
    );
});

test("established nodes stay fixed, while tissue ages and leaves belong to existing shoots", () => {
  const young = growBranch(createGrowingBranch(4), 60);
  const before = JSON.stringify(young);
  const old = growBranch(young, 100);
  assert.equal(JSON.stringify(young), before);
  for (const axis of young.axes) {
    const later = old.axes.find((a) => a.id === axis.id)!;
    for (let i = 0; i < axis.nodes.length; i++)
      assert.deepEqual(later.nodes[i].position, axis.nodes[i].position);
  }
  assert.ok(old.axes[0].nodes.some((n) => n.woody));
  assert.ok(old.events.some((e) => e.kind === "wood-formed"));
  assert.ok(old.events.some((e) => e.kind === "leaves-shed"));
  const drawing = branchGrowthDrawing(old);
  assert.equal(drawing.shoots.length, old.axes.length);
  assert.ok(drawing.shoots.some((s) => s.scales.length > 0));
  assert.ok(drawing.shoots[0].woodPointCount! > 2);
});

test("zero growth capacity preserves geometry and dormant opportunities, then growth recovers", () => {
  const start = growBranch(createGrowingBranch(1), 20);
  const stopped = growBranch(start, 10, 0);
  assert.deepEqual(
    stopped.axes.map((a) => a.nodes.map((n) => n.position)),
    start.axes.map((a) => a.nodes.map((n) => n.position)),
  );
  assert.equal(stopped.axes.length, start.axes.length);
  const recovered = growBranch(stopped, 10, 1);
  assert.ok(
    recovered.axes.reduce((n, a) => n + a.nodes.length, 0) >
      stopped.axes.reduce((n, a) => n + a.nodes.length, 0),
  );
});

test("fixed seed ensembles stay finite at multiple ages and reject invalid inputs", () => {
  for (let seed = 1; seed <= 8; seed++)
    for (const steps of [40, 100, 200]) {
      const branch = growBranch(createGrowingBranch(seed), steps);
      assert.equal(branch.step, steps);
      assert.ok(branch.axes.length <= branchGrowthRules.maxAxes);
      for (const axis of branch.axes)
        for (const n of axis.nodes)
          assert.ok(
            [n.position.x, n.position.y, n.position.z].every(Number.isFinite),
          );
    }
  for (const seed of [-1, NaN, 1.5])
    assert.throws(() => createGrowingBranch(seed));
  for (const step of [-1, Infinity, 201, 0.5])
    assert.throws(() => growBranch(createGrowingBranch(), step));
  assert.throws(() => growBranch(createGrowingBranch(), 1, 2));
});

test("leaf retention starts when a node has enough established geometry to bear leaves", () => {
  const branch = growBranch(createGrowingBranch(1), 160);
  for (const event of branch.events.filter((e) => e.kind === "leaves-shed")) {
    const separator = event.organId.lastIndexOf(":node:");
    const axis = branch.axes.find(
      (a) => a.id === event.organId.slice(0, separator),
    )!;
    const index = Number(event.organId.slice(separator + 6));
    assert.ok(axis.nodes[index + 1]);
    assert.ok(
      event.step - axis.nodes[index + 1].bornStep >=
        branchGrowthRules.leafRetention[axis.order],
    );
  }
  const before = JSON.stringify(branch);
  const leafy = branchGrowthDrawing(branch);
  const bare = branchGrowthDrawing(branch, false);
  assert.deepEqual(
    leafy.shoots.map((shoot) => ({ ...shoot, scales: [] })),
    bare.shoots,
  );
  assert.equal(JSON.stringify(branch), before);
});
