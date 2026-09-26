import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createPlant,
  growPlant,
  uniformEnvironment,
  serializePlant,
} from "../../lib/plant-growth/index.ts";
import { growthDrawing, growthDrawingBounds } from "./growth-drawing.ts";
import { treeDrawingBounds } from "./procedural-tree.ts";

test("projects every living segment into the existing painter contract without altering growth", () => {
  const plant = growPlant(createPlant(), uniformEnvironment(), 25);
  const snapshot = serializePlant(plant);
  const drawing = growthDrawing(plant);
  assert.equal(drawing.wood.length, plant.segments.length);
  assert.equal(drawing.wires.length, 0);
  assert.ok(drawing.sprays.length > 0);
  for (const segment of plant.segments) {
    const wood = drawing.wood.find((w) => w.id === segment.id)!;
    assert.equal(wood.center[0].x, segment.start.x * 800);
    assert.equal(wood.center[0].y, -segment.start.y * 800);
    assert.equal(wood.center.at(-1)!.x, segment.end.x * 800);
    assert.equal(wood.center.at(-1)!.y, -segment.end.y * 800);
    assert.ok(
      wood.outline.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
    );
  }
  const rotated = growthDrawing(plant, {
    azimuth: Math.PI / 2,
    foliage: false,
  });
  assert.notDeepEqual(drawing.wood, rotated.wood);
  assert.equal(rotated.sprays.length, 0);
  assert.equal(serializePlant(plant), snapshot);
  assert.ok(treeDrawingBounds(drawing).height > 0);
});

test("keeps a seedling and an end-on projected segment finite", () => {
  const seedling = createPlant();
  const drawing = growthDrawing({
    ...seedling,
    segments: [{ ...seedling.segments[0], end: { x: 0, y: 0, z: 0.02 } }],
  });
  assert.ok(
    drawing.wood[0].outline.every(
      (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
    ),
  );
  assert.throws(() => growthDrawing(seedling, { azimuth: NaN }));
});

test("a lateral shoot does not pinch the rendered thickness of a continuing axis", () => {
  const plant = growPlant(createPlant(), uniformEnvironment(), 25);
  const drawing = growthDrawing(plant);
  for (const segment of plant.segments) {
    const continuation = plant.segments.find(
      (s) => s.parentId === segment.id && s.axisId === segment.axisId,
    );
    if (!continuation) continue;
    const wood = drawing.wood.find((w) => w.id === segment.id)!;
    assert.ok(
      Math.abs(
        wood.radii.at(-1)! -
          Math.min(segment.radius, continuation.radius) * 800,
      ) < 1e-10,
    );
  }
});

test("foliage expiration removes sprays at the retention boundary while preserving wood", () => {
  const initial = createPlant();
  const darkness = uniformEnvironment({ light: 0 });
  const before = growPlant(
    initial,
    darkness,
    initial.profile.leafRetention - 1,
  );
  const after = growPlant(before, darkness);
  assert.equal(before.segments[0].leafArea, initial.profile.leafArea);
  assert.equal(after.segments[0].leafArea, 0);
  const beforeDrawing = growthDrawing(before);
  const afterDrawing = growthDrawing(after);
  assert.ok(beforeDrawing.sprays.length > 0);
  assert.equal(afterDrawing.sprays.length, 0);
  assert.deepEqual(afterDrawing.wood, beforeDrawing.wood);
  assert.equal(initial.segments[0].leafArea, initial.profile.leafArea);
});

test("broadleaf previews replace juniper sprays and include leaves in their view bounds", () => {
  const plant = growPlant(createPlant(), uniformEnvironment(), 10);
  for (const leafStyle of ["broad", "small"] as const) {
    const drawing = growthDrawing(plant, { leafStyle });
    assert.equal(drawing.sprays.length, 0);
    assert.ok(drawing.leaves.length > 0);
    const bounds = growthDrawingBounds(drawing);
    for (const leaf of drawing.leaves)
      for (const point of leaf.outline) {
        assert.ok(point.x >= bounds.x && point.x <= bounds.x + bounds.width);
        assert.ok(point.y >= bounds.y && point.y <= bounds.y + bounds.height);
      }
    assert.equal(
      growthDrawing(plant, { leafStyle, foliage: false }).leaves.length,
      0,
    );
    assert.deepEqual(drawing.wood, growthDrawing(plant).wood);
  }
});
