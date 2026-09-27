import { test } from "node:test";
import assert from "node:assert/strict";
import { createPlant, growPlant } from "../../lib/plant-growth/index.ts";
import { ensembleView, outlinePath } from "./development-view.ts";

test("keeps all ensemble individuals on one physical scale with their origins aligned", () => {
  const plants = [
    createPlant(),
    growPlant(createPlant({ seed: 2 }), undefined, 20),
  ];
  const view = ensembleView(plants, 0);
  assert.equal(view.drawings.length, 2);
  for (const drawing of view.drawings) {
    assert.equal(drawing.wood[0].center[0].x, 0);
    assert.equal(Math.abs(drawing.wood[0].center[0].y), 0);
    for (const wood of drawing.wood)
      for (const point of wood.outline) {
        assert.ok(
          point.x >= view.bounds.x &&
            point.x <= view.bounds.x + view.bounds.width,
        );
        assert.ok(
          point.y >= view.bounds.y &&
            point.y <= view.bounds.y + view.bounds.height,
        );
      }
  }
  assert.equal(view.drawings[0].wood[0].center.at(-1)!.y, -20);
  assert.ok(view.bounds.height > 20);
});

test("rotation changes the projection without changing plant geometry or ensemble order", () => {
  const plants = [growPlant(createPlant({ seed: 3 }), undefined, 15)];
  const before = JSON.stringify(plants);
  assert.notDeepEqual(
    ensembleView(plants, 0).drawings,
    ensembleView(plants, Math.PI / 2).drawings,
  );
  assert.equal(JSON.stringify(plants), before);
  assert.deepEqual(ensembleView([], 0), {
    drawings: [],
    bounds: { x: -20, y: -40, width: 40, height: 60 },
  });
  assert.throws(() => ensembleView(plants, NaN));
});

test("serializes SVG outlines identically across subpixel floating-point noise", () => {
  assert.equal(
    outlinePath([
      { x: -0.00000001, y: 1.23456789012345 },
      { x: 2, y: -3 },
    ]),
    outlinePath([
      { x: 0, y: 1.23456789012346 },
      { x: 2, y: -3 },
    ]),
  );
  assert.equal(
    outlinePath([{ x: 1.23456, y: -2.34567 }]),
    "M 1.2346,-2.3457 Z",
  );
});
