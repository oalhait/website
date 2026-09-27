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

test("renewal preserves the first growth window and extends existing tips without moving old wood", () => {
  const baseline = growBranch(createGrowingBranch(1), 200);
  const first = growBranch(createGrowingBranch(1, "renewing"), 200);
  assert.deepEqual(first.axes, baseline.axes);
  assert.deepEqual(first.buds, baseline.buds);
  const snapshot = JSON.stringify(first);
  const renewed = growBranch(first, 100);
  assert.equal(JSON.stringify(first), snapshot);
  assert.equal(renewed.cycle, 2);
  assert.ok(renewed.axes.some((a) => a.units.length > 1));
  assert.ok(renewed.events.some((e) => e.kind === "tip-inactive"));
  assert.ok(renewed.events.some((e) => e.kind === "tip-renewed"));
  for (const old of first.axes) {
    const next = renewed.axes.find((a) => a.id === old.id)!;
    assert.deepEqual(
      next.nodes.slice(0, old.nodes.length).map((n) => n.position),
      old.nodes.map((n) => n.position),
    );
    for (let i = 1; i < next.units.length; i++) {
      assert.equal(next.units[i].startNode, next.units[i - 1].endNode);
      assert.ok(next.units[i].startStep > next.units[i - 1].completedStep!);
    }
  }
});

test("terminal decisions occur once per window and replay across batching, pauses and JSON resumption", () => {
  const first = growBranch(createGrowingBranch(2, "renewing"), 200);
  const paused = growBranch(first, 10, 0);
  assert.deepEqual(
    paused.axes.map((a) => a.decisions),
    first.axes.map((a) => a.decisions),
  );
  const recovered = growBranch(paused, 20);
  assert.ok(
    recovered.events.some((e) => e.kind === "tip-renewed" && e.step === 211),
  );
  const final = growBranch(createGrowingBranch(2, "renewing"), 400);
  assert.deepEqual(
    final,
    growBranch(JSON.parse(JSON.stringify(growBranch(first, 110))), 90),
  );
  for (const axis of final.axes) {
    assert.equal(
      new Set(axis.decisions.map((d) => d.cycle)).size,
      axis.decisions.length,
    );
    for (const decision of axis.decisions) {
      assert.equal(
        decision.outcome,
        decision.draw < decision.probability ? "renewed" : "inactive",
      );
      assert.equal(
        final.events.filter(
          (e) =>
            e.organId === axis.id &&
            e.step === decision.step &&
            e.kind.startsWith("tip-"),
        ).length,
        1,
      );
    }
  }
  const deferred = growBranch(growBranch(first, 100, 0), 1);
  assert.ok(deferred.axes.some((a) => a.decisions.some((d) => d.cycle === 3)));
  assert.ok(
    deferred.axes.every((a) => a.decisions.every((d) => d.cycle !== 2)),
  );
  assert.ok(
    final.axes.some(
      (a) =>
        a.decisions.some((d) => d.cycle === 2 && d.outcome === "inactive") &&
        a.decisions.some((d) => d.cycle === 3 && d.outcome === "renewed"),
    ),
  );
  assert.equal(final.status, "limit");
  assert.throws(() => growBranch(final, 1));
  assert.throws(
    () => growBranch({ ...first, version: 1 } as unknown as typeof first, 1),
    /version/i,
  );
});

test("renewal remains bounded across all eight seeds and produces connected laterals on new tissue", () => {
  for (let seed = 1; seed <= 8; seed++) {
    const branch = growBranch(createGrowingBranch(seed, "renewing"), 400);
    assert.ok(branch.axes.length <= branchGrowthRules.renewalMaxAxes);
    assert.ok(branch.axes.some((a) => a.units.length >= 3));
    assert.ok(branch.axes.some((a) => a.bornStep > 200));
    for (const axis of branch.axes) {
      assert.ok(
        axis.nodes.every((n) =>
          Object.values(n.position).every(Number.isFinite),
        ),
      );
      if (axis.parentId) {
        const parent = branch.axes.find((a) => a.id === axis.parentId)!;
        assert.deepEqual(
          axis.nodes[0].position,
          parent.nodes[axis.parentNode].position,
        );
      }
    }
  }
});
