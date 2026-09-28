import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDevelopmentPlant,
  growDevelopmentPlant,
  serializeDevelopmentPlant,
  deserializeDevelopmentPlant,
  developmentDrawingPlant,
  summarizeDevelopmentPlant,
  maxDevelopmentSteps,
  maxDevelopmentSegments,
} from "./development-legacy.ts";

test("development is reproducible across seeds, batches, and saved resumptions", () => {
  const initial = createDevelopmentPlant({ seed: 17 });
  const mature = growDevelopmentPlant(initial, {}, 80);
  assert.deepEqual(mature, growDevelopmentPlant(initial, {}, 80));
  assert.notDeepEqual(
    mature,
    growDevelopmentPlant(createDevelopmentPlant({ seed: 18 }), {}, 80),
  );
  const halfway = growDevelopmentPlant(initial, {}, 37);
  assert.deepEqual(
    growDevelopmentPlant(
      deserializeDevelopmentPlant(serializeDevelopmentPlant(halfway)),
      {},
      43,
    ),
    mature,
  );
  assert.equal(initial.step, 0);
});

test("shoot types have finite growth units and lateral bud fate is decided once", () => {
  const plant = growDevelopmentPlant(createDevelopmentPlant(), {}, 120);
  assert.deepEqual(
    new Set(plant.axes.map((axis) => axis.shootType)),
    new Set(["leader", "extension", "short"]),
  );
  assert.ok(
    plant.axes.some(
      (axis) => axis.shootType === "short" && axis.state === "arrested",
    ),
  );
  assert.ok(
    plant.events.some((event) => event.reason === "growth-unit-complete"),
  );
  for (const bud of plant.buds) {
    const decisions = plant.events.filter(
      (event) =>
        event.organId === bud.id &&
        (event.reason === "bud-released" || event.reason === "bud-suppressed"),
    );
    assert.ok(decisions.length <= 1);
    if (bud.state !== "dormant") assert.equal(decisions.length, 1);
  }
});

test("only immature tips elongate and mature nodes retain connected attachments", () => {
  const young = growDevelopmentPlant(createDevelopmentPlant(), {}, 40);
  const old = growDevelopmentPlant(young, {}, 20);
  for (const segment of young.segments.filter((segment) => segment.mature)) {
    const after = old.segments.find(
      (candidate) => candidate.id === segment.id,
    )!;
    assert.deepEqual(after.start, segment.start);
    assert.deepEqual(after.end, segment.end);
  }
  for (const axis of old.axes)
    assert.ok(
      old.segments.filter(
        (segment) => segment.axisId === axis.id && !segment.mature,
      ).length <= 1,
    );
  for (const segment of old.segments.slice(1)) {
    const parent = old.segments.find(
      (candidate) => candidate.id === segment.parentId,
    )!;
    assert.ok(parent.mature);
    assert.deepEqual(segment.start, parent.end);
  }
  const first = growDevelopmentPlant(createDevelopmentPlant(), {}, 1);
  const second = growDevelopmentPlant(first, {}, 1);
  assert.ok(second.segments[1].length > first.segments[1].length);
});

test("curvature is persistent along a shoot and bounded by traveled length", () => {
  const plant = growDevelopmentPlant(createDevelopmentPlant(), {}, 80);
  for (const segment of plant.segments.slice(1)) {
    const parent = plant.segments.find(
      (candidate) => candidate.id === segment.parentId,
    )!;
    if (parent.axisId !== segment.axisId) continue;
    const a = parent.direction;
    const b = segment.direction;
    const angle = Math.acos(
      Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z)),
    );
    assert.ok(angle <= segment.targetLength * 6 + 1e-7);
  }
});

test("resource stress suspends growth and can recover without moving existing wood", () => {
  for (const stress of [{ light: 0 }, { water: 0 }, { temperatureC: -10 }]) {
    const initial = growDevelopmentPlant(createDevelopmentPlant(), {}, 12);
    const arrested = growDevelopmentPlant(initial, stress, 10);
    assert.deepEqual(arrested.segments, initial.segments);
    assert.ok(
      arrested.events.some((event) => event.reason === "environment-arrest"),
    );
    const recovered = growDevelopmentPlant(arrested, {}, 12);
    assert.ok(recovered.segments.length > arrested.segments.length);
  }
});

test("scene environments are sampled locally and recorded for exact replay", () => {
  const plant = growDevelopmentPlant(
    createDevelopmentPlant(),
    ({ position }) => ({
      light: position.y > 0.1 ? 0.3 : 1,
      water: 0.8,
      temperatureC: 22,
      lightDirection: { x: 1, y: 1, z: 0 },
    }),
    80,
  );
  assert.deepEqual(
    deserializeDevelopmentPlant(serializeDevelopmentPlant(plant)),
    plant,
  );
  assert.ok(
    plant.history.some((record) =>
      record.samples.some((sample) => sample.conditions.light === 0.3),
    ),
  );
});

test("a shaded lateral bud responds to its node instead of its distant sunny tip", () => {
  let distantBudSamples = 0;
  const plant = growDevelopmentPlant(
    createDevelopmentPlant(),
    ({ position, segmentId, organId, plant }) => {
      const segment = plant.segments.find(
        (candidate) => candidate.id === segmentId,
      )!;
      assert.deepEqual(position, segment.end);
      const isBud = organId.includes(":bud:");
      if (
        isBud &&
        plant.axes.find((axis) => axis.id === segment.axisId)!.tipId !==
          segmentId
      )
        distantBudSamples++;
      return {
        light: isBud ? 0 : 1,
        water: 0.8,
        temperatureC: 22,
        lightDirection: { x: 0, y: 1, z: 0 },
      };
    },
    80,
  );
  assert.ok(distantBudSamples > 0);
  assert.equal(plant.axes.length, 1);
  assert.ok(plant.buds.some((bud) => bud.state === "suppressed"));
  assert.deepEqual(
    deserializeDevelopmentPlant(serializeDevelopmentPlant(plant)),
    plant,
  );
});

test("growth remains above ground and respects finite simulation capacity across seeds", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const plant = growDevelopmentPlant(
      createDevelopmentPlant({ seed }),
      {},
      maxDevelopmentSteps,
    );
    assert.ok(plant.segments.length <= maxDevelopmentSegments);
    assert.notEqual(plant.status, "growing");
    for (const segment of plant.segments)
      assert.ok(segment.start.y >= 0 && segment.end.y >= 0);
  }
  assert.throws(() =>
    growDevelopmentPlant(createDevelopmentPlant(), {}, maxDevelopmentSteps + 1),
  );
});

test("imports reject tampered geometry, history, fates, and nonfinite inputs", () => {
  const plant = growDevelopmentPlant(createDevelopmentPlant(), {}, 20);
  for (const mutate of [
    (value: typeof plant) => {
      value.segments[1].end = { ...value.segments[1].end, y: -1 };
    },
    (value: typeof plant) => {
      value.segments[1].end = { ...value.segments[1].end, x: Infinity };
    },
    (value: typeof plant) => {
      value.buds[0].state = "spent";
    },
    (value: typeof plant) => {
      value.history[0].samples[0].conditions = {
        ...value.history[0].samples[0].conditions,
        light: 2,
      };
    },
  ]) {
    const value = structuredClone(plant);
    mutate(value);
    assert.throws(() => deserializeDevelopmentPlant(JSON.stringify(value)));
  }
  assert.throws(() => createDevelopmentPlant({ seed: NaN }));
  assert.throws(() => growDevelopmentPlant(plant, { water: Infinity }));
});

test("renderer adapter and metrics describe the same developmental graph", () => {
  const plant = growDevelopmentPlant(createDevelopmentPlant(), {}, 80);
  const drawing = developmentDrawingPlant(plant);
  const metrics = summarizeDevelopmentPlant(plant);
  assert.equal(drawing.segments.length, metrics.segments);
  assert.equal(drawing.axes.length, metrics.axes);
  assert.ok(metrics.height > 0 && metrics.width > 0);
  assert.equal(metrics.activeTips + metrics.arrestedTips, plant.axes.length);
  assert.ok(
    drawing.segments.every(
      (segment) => Number.isFinite(segment.radius) && segment.radius > 0,
    ),
  );
});

test("imports tolerate last-bit geometry noise but reject meaningful edits", () => {
  const plant = growDevelopmentPlant(createDevelopmentPlant(), {}, 20);
  const snapshot = structuredClone(plant);
  snapshot.segments[1].end = { ...snapshot.segments[1].end, x: snapshot.segments[1].end.x + 1e-15 };
  assert.deepEqual(
    deserializeDevelopmentPlant(JSON.stringify(snapshot)),
    plant,
  );
  snapshot.segments[1].end = { ...snapshot.segments[1].end, x: snapshot.segments[1].end.x + 1e-6 };
  assert.throws(() => deserializeDevelopmentPlant(JSON.stringify(snapshot)));
});
