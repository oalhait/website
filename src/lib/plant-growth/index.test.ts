import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createPlant,
  growPlant,
  uniformEnvironment,
  serializePlant,
  deserializePlant,
  californiaJuniper,
} from "./index.ts";

const environment = uniformEnvironment();

test("grows new connected organs from a seedling with reproducible seed variation", () => {
  const initial = createPlant({ seed: 17 });
  assert.equal(initial.segments.length, 1);
  const grown = growPlant(initial, environment, 25);
  assert.ok(grown.segments.length > 12);
  assert.ok(grown.axes.length > 2);
  assert.deepEqual(
    grown,
    growPlant(createPlant({ seed: 17 }), environment, 25),
  );
  assert.notDeepEqual(
    grown.segments,
    growPlant(createPlant({ seed: 18 }), environment, 25).segments,
  );
  assert.equal(initial.step, 0);
  assert.equal(initial.segments.length, 1);
  for (const segment of grown.segments.slice(1)) {
    const parent = grown.segments.find((s) => s.id === segment.parentId);
    assert.ok(parent);
    assert.deepEqual(segment.start, parent.end);
    assert.ok(segment.bornStep > parent.bornStep);
    assert.ok(grown.axes.some((a) => a.id === segment.axisId));
  }
});

test("batching, save/resume, and collection order preserve the same trajectory", () => {
  const initial = createPlant({ seed: 21 });
  const midway = growPlant(initial, environment, 12);
  const resumed = growPlant(
    deserializePlant(serializePlant(midway)),
    environment,
    13,
  );
  assert.deepEqual(resumed, growPlant(initial, environment, 25));
  const reordered = {
    ...midway,
    segments: [...midway.segments].reverse(),
    buds: [...midway.buds].reverse(),
    axes: [...midway.axes].reverse(),
  };
  assert.deepEqual(growPlant(reordered, environment, 13), resumed);
});

test("established wood keeps its position and never shrinks as growth proceeds", () => {
  const young = growPlant(createPlant(), environment, 12);
  const old = growPlant(young, environment, 12);
  for (const segment of young.segments) {
    const next = old.segments.find((s) => s.id === segment.id)!;
    assert.deepEqual(next.start, segment.start);
    assert.deepEqual(next.end, segment.end);
    assert.ok(next.radius >= segment.radius);
  }
});

test("darkness, unavailable water, and cold arrest extension without removing wood", () => {
  for (const conditions of [
    { light: 0 },
    { water: 0 },
    { temperatureC: -10 },
  ]) {
    const initial = createPlant();
    const stopped = growPlant(initial, uniformEnvironment(conditions), 10);
    assert.deepEqual(
      stopped.segments.map((s) => s.end),
      initial.segments.map((s) => s.end),
    );
    assert.equal(stopped.history.at(-1)?.newSegments.length, 0);
    assert.equal(stopped.step, 10);
  }
});

test("local scene samples affect growth and light direction changes only future geometry", () => {
  const profile = {
    ...californiaJuniper,
    phototropism: 0.6,
    branchingProbability: 0,
  };
  const initial = createPlant({ profile });
  const left = growPlant(
    initial,
    uniformEnvironment({ lightDirection: { x: -1, y: 1, z: 0 } }),
    12,
  );
  const right = growPlant(
    initial,
    uniformEnvironment({ lightDirection: { x: 1, y: 1, z: 0 } }),
    12,
  );
  assert.ok(left.segments.at(-1)!.end.x < right.segments.at(-1)!.end.x);
  const shadow = growPlant(
    initial,
    ({ position }) => ({
      light: position.y > 0.08 ? 0 : 1,
      water: 1,
      temperatureC: 22,
      lightDirection: { x: 0, y: 1, z: 0 },
    }),
    20,
  );
  assert.ok(shadow.segments.length < right.segments.length);
  assert.deepEqual(left.segments[0].end, initial.segments[0].end);
});

test("reports computational capacity without deleting structure or overspending resources", () => {
  const capped = growPlant(createPlant({ maxSegments: 8 }), environment, 40);
  assert.equal(capped.segments.length, 8);
  assert.equal(capped.status, "capacity");
  for (const record of capped.history) {
    assert.ok(record.spent <= record.available + 1e-10);
    assert.ok(record.available >= 0);
  }
});

test("rejects invalid options, missing environment data, and malformed snapshots", () => {
  assert.throws(() => createPlant({ seed: NaN }));
  assert.throws(() =>
    createPlant({ profile: { ...californiaJuniper, internodeLength: -1 } }),
  );
  assert.throws(() => growPlant(createPlant(), environment, 1.5));
  assert.throws(() =>
    growPlant(createPlant(), () => ({
      light: NaN,
      water: 1,
      temperatureC: 20,
      lightDirection: { x: 0, y: 1, z: 0 },
    })),
  );
  assert.throws(() => deserializePlant("{}"));
  const broken = JSON.parse(
    serializePlant(growPlant(createPlant(), environment, 8)),
  );
  broken.segments[1].parentId = "missing";
  assert.throws(() => deserializePlant(JSON.stringify(broken)));
});

test("a capacity stop does not keep sampling the environment or accumulating history", () => {
  const capped = growPlant(createPlant({ maxSegments: 8 }), environment, 40);
  const resumed = growPlant(
    capped,
    () => {
      throw new Error("should not sample");
    },
    10,
  );
  assert.deepEqual(resumed, capped);
});

test("recorded local conditions replay a varying environment exactly", () => {
  const initial = createPlant();
  const varied = growPlant(
    initial,
    (query) =>
      uniformEnvironment({
        water: query.step % 4 === 0 ? 0.2 : 0.9,
        lightDirection: { x: 0.4, y: 1, z: 0.2 },
      })(query),
    25,
  );
  const replay = growPlant(
    initial,
    (query) =>
      varied.history[query.step - 1].samples.find(
        (s) => s.segmentId === query.segmentId,
      )!.conditions,
    25,
  );
  assert.deepEqual(replay, varied);
});

test("rejects a snapshot with mismatched bud and axis attachments", () => {
  const plant = growPlant(createPlant(), environment, 25);
  const broken = JSON.parse(serializePlant(plant));
  broken.buds[0].axisId = "a9999";
  assert.throws(() => deserializePlant(JSON.stringify(broken)));
  broken.buds[0].axisId = broken.axes.find(
    (a: { id: string }) =>
      a.id !==
      broken.segments.find(
        (s: { id: string }) => s.id === broken.buds[0].segmentId,
      ).axisId,
  ).id;
  assert.throws(() => deserializePlant(JSON.stringify(broken)));
});

test("canopy shading reduces exposure below foliage and stays reproducible across storage order", async () => {
  const { canopyEnvironment } = await import("./index.ts");
  const plant = growPlant(createPlant(), environment, 15);
  const background = uniformEnvironment();
  const canopy = canopyEnvironment(background);
  const query = {
    plant,
    position: plant.segments[0].end,
    segmentId: "s0",
    step: 16,
  };
  assert.ok(canopy(query).light < background(query).light);
  assert.deepEqual(
    canopy(query),
    canopy({
      ...query,
      plant: { ...plant, segments: [...plant.segments].reverse() },
    }),
  );
  assert.deepEqual(
    growPlant(plant, canopy, 5),
    growPlant(plant, canopyEnvironment(background), 5),
  );
});

test("rejects duplicate terminal buds and inconsistent capacity status on import", () => {
  const plant = growPlant(createPlant(), environment, 10);
  const duplicate = JSON.parse(serializePlant(plant));
  duplicate.buds.push({
    ...duplicate.buds.find((b: { kind: string }) => b.kind === "terminal"),
    id: "unexpected-tip",
  });
  assert.throws(() => deserializePlant(JSON.stringify(duplicate)));
  const capacity = { ...plant, status: "capacity" };
  assert.throws(() => deserializePlant(JSON.stringify(capacity)));
});

test("stops at a reported history budget while preserving a loadable snapshot", () => {
  const plant = growPlant(createPlant(), environment, 25);
  const aged = growPlant(plant, uniformEnvironment({ light: 0 }), 975);
  assert.equal(aged.status, "history-capacity");
  assert.ok(aged.step < 1000);
  assert.deepEqual(deserializePlant(serializePlant(aged)), aged);
  assert.deepEqual(
    aged.segments.map((s) => s.end),
    plant.segments.map((s) => s.end),
  );
  assert.deepEqual(
    growPlant(aged, () => {
      throw new Error("should not sample");
    }),
    aged,
  );
});

test("opposing growth tendencies retain a finite heading when they cancel", () => {
  const initial = createPlant({
    profile: {
      ...californiaJuniper,
      phototropism: 1,
      gravitropism: 0,
      tortuosity: 0,
    },
  });
  const grown = growPlant(
    initial,
    uniformEnvironment({ lightDirection: { x: 0, y: -1, z: 0 } }),
    8,
  );
  assert.ok(grown.segments.length > 1);
  assert.ok(
    grown.segments.every((s) =>
      [s.end.x, s.end.y, s.end.z].every(Number.isFinite),
    ),
  );
  assert.deepEqual(deserializePlant(serializePlant(grown)), grown);
});

test("recorded diagonal light directions replay without renormalization drift", () => {
  const initial = createPlant();
  const original = growPlant(
    initial,
    () => ({
      light: 1,
      water: 1,
      temperatureC: 22,
      lightDirection: { x: 3, y: 3, z: 3 },
    }),
    20,
  );
  const replay = growPlant(
    initial,
    (query) =>
      original.history[query.step - 1].samples.find(
        (s) => s.segmentId === query.segmentId,
      )!.conditions,
    20,
  );
  assert.deepEqual(replay, original);
});

test("rejects imported geometry outside the model growth bounds before rendering", () => {
  const stretchedSeedling = JSON.parse(serializePlant(createPlant()));
  stretchedSeedling.segments[0].end.y = 10000;
  assert.throws(() => deserializePlant(JSON.stringify(stretchedSeedling)));
  const stretchedShoot = JSON.parse(
    serializePlant(growPlant(createPlant(), environment, 8)),
  );
  stretchedShoot.segments[1].end.y += 100;
  assert.throws(() => deserializePlant(JSON.stringify(stretchedShoot)));
  const swollen = JSON.parse(serializePlant(createPlant()));
  swollen.segments[0].radius = 1;
  assert.throws(() => deserializePlant(JSON.stringify(swollen)));
});
