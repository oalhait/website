import { test } from "node:test";
import assert from "node:assert/strict";
import { createResourceTrial, growResourceTrial } from "./branch-resource.ts";
import {
  measureResourceShoots,
  measureResourceTrial,
} from "./shoot-measurements.ts";

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9);

test("measures built internodes rather than stored lengths or potential targets", () => {
  const plant = createResourceTrial(1);
  plant.axes[1].segments[0].length = 999;
  plant.axes[1].segments[0].targetLength = 1000;
  const upper = measureResourceShoots(plant).find((a) => a.id === "upper")!;
  close(upper.length, 4.4);
  assert.equal(upper.internodes.length, 2);
  close(upper.internodes[0].length, 2.2);
  assert.equal(upper.internodes[0].target, 1000);
  close(upper.stemDiameter, 0.44);
});

test("reports attachment-relative angles, lateral proportions and mature nodes", () => {
  const plant = growResourceTrial(createResourceTrial(2), 96, 1);
  const measurements = measureResourceShoots(plant);
  const upper = measurements.find((a) => a.id === "upper")!;
  assert.equal(upper.children.length, 3);
  for (const id of upper.children) {
    const lateral = measurements.find((a) => a.id === id)!;
    assert.equal(lateral.internodes.length, 12);
    assert.ok(lateral.internodes.every((n) => n.mature));
    assert.ok(lateral.insertionAngle! > 35 && lateral.insertionAngle! < 39);
    close(lateral.parentLengthRatio!, lateral.length / upper.length);
  }
  assert.equal(measurements[0].insertionAngle, null);
  assert.equal(measurements[0].parentLengthRatio, null);
});

test("measurements stay unchanged after translating and rotating the fixture", () => {
  const plant = growResourceTrial(createResourceTrial(1), 48, 1);
  const rotated = structuredClone(plant);
  for (const a of rotated.axes) {
    for (const s of a.segments) {
      for (const key of ["start", "end"] as const) {
        const p = s[key];
        s[key] = { x: -p.y + 30, y: p.z - 40, z: p.x + 50 };
      }
    }
  }
  const a = measureResourceShoots(plant),
    b = measureResourceShoots(rotated);
  a.forEach((v, i) => {
    close(v.length, b[i].length);
    if (v.insertionAngle !== null)
      close(v.insertionAngle, b[i].insertionAngle!);
  });
});

test("zero-length organs retain node identity without inventing an insertion angle", () => {
  const plant = createResourceTrial(1);
  const upper = plant.axes[1];
  upper.segments.forEach((s) => {
    s.end = { ...s.start };
  });
  const measured = measureResourceShoots(plant).find((a) => a.id === "upper")!;
  close(measured.length, 0);
  assert.equal(measured.internodes.length, 2);
  assert.equal(measured.insertionAngle, null);
});

test("fixture summaries measure centerline extent, completed geometry and live reserves separately", () => {
  const plant = createResourceTrial(1);
  const result = measureResourceTrial(plant);
  assert.equal(result.axes, 3);
  assert.equal(result.livingAxes, 3);
  assert.equal(result.nodes, 7);
  close(result.length, 42.8);
  close(result.reserve, 0.7);
  close(result.span.x, 34);
  assert.ok(result.span.y > 7 && result.span.z < 1);
  const empty = measureResourceTrial({ ...plant, axes: [] });
  assert.deepEqual(empty, {
    axes: 0,
    livingAxes: 0,
    nodes: 0,
    length: 0,
    reserve: 0,
    span: { x: 0, y: 0, z: 0 },
  });
});
