import { test } from "node:test";
import assert from "node:assert/strict";
import { needleTuft, barkSurface } from "./tree-materials.ts";
import { buildTreeDrawing, createGardenTree } from "./procedural-tree.ts";

const spray = {
  id: "tip:1",
  branchId: "tip",
  origin: { x: 20, y: 30 },
  angle: -Math.PI / 2,
  length: 12,
  tone: 0.6,
};

test("needle tufts have filled tapered bodies and bounded highlights", () => {
  const needles = needleTuft(spray);
  assert.ok(needles.length >= 9);
  for (const needle of needles) {
    assert.ok(needle.outline.length >= 12);
    for (const p of [...needle.outline, ...needle.highlight]) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
      assert.ok(
        Math.hypot(p.x - spray.origin.x, p.y - spray.origin.y) <
          spray.length * 2,
      );
    }
    const area = (points: readonly { x: number; y: number }[]) =>
      Math.abs(
        points.reduce((sum, p, i) => {
          const q = points[(i + 1) % points.length];
          return sum + p.x * q.y - q.x * p.y;
        }, 0),
      ) / 2;
    assert.ok(area(needle.outline) > 1);
    assert.ok(area(needle.highlight) < area(needle.outline));
  }
});

test("moving and rotating a tuft carries its complete painted surfaces without changing its marks", () => {
  const original = needleTuft(spray);
  const moved = needleTuft({
    ...spray,
    origin: { x: 35, y: 24 },
    angle: spray.angle + Math.PI / 2,
  });
  original.forEach((needle, i) => {
    for (const field of ["outline", "highlight"] as const)
      needle[field].forEach((p, j) => {
        const q = moved[i][field][j];
        assert.ok(
          Math.hypot(q.x - (35 - (p.y - 30)), q.y - (24 + (p.x - 20))) < 1e-8,
        );
      });
    assert.equal(needle.tone, moved[i].tone);
  });
  assert.deepEqual(needleTuft(spray), original);
});

test("bark relief stays deterministic and attached to the wood when translated", () => {
  const wood = buildTreeDrawing(createGardenTree()).wood.find((w) => w.trunk)!;
  const surface = barkSurface(wood);
  assert.ok(surface.ridges.length > 5 && surface.hollows.length > 3);
  assert.deepEqual(barkSurface(wood), surface);
  const move = (p: { x: number; y: number }) => ({ x: p.x + 40, y: p.y - 20 });
  const moved = barkSurface({
    ...wood,
    center: wood.center.map(move),
    outline: wood.outline.map(move),
    grain: wood.grain.map((g) => g.map(move)),
  });
  for (const key of ["ridges", "hollows"] as const)
    surface[key].forEach((patch, i) =>
      patch.outline.forEach((p, j) =>
        assert.ok(
          Math.hypot(
            moved[key][i].outline[j].x - p.x - 40,
            moved[key][i].outline[j].y - p.y + 20,
          ) < 1e-8,
        ),
      ),
    );
});

test("wood pigment is deterministic opaque color with bounded resolution and adjustable texture", async () => {
  const { woodPigment } = await import("./tree-materials.ts");
  const { gardenPalette } = await import("./tree-painter.ts");
  const wood = buildTreeDrawing(createGardenTree()).wood[0];
  const pigment = woodPigment(wood, gardenPalette, 0.8);
  assert.ok(pigment.width <= 96 && pigment.height <= 1024);
  assert.equal(pigment.pixels.length, pigment.width * pigment.height * 4);
  for (let i = 3; i < pigment.pixels.length; i += 4)
    assert.equal(pigment.pixels[i], 255);
  assert.deepEqual(woodPigment(wood, gardenPalette, 0.8), pigment);
  assert.notDeepEqual(
    woodPigment(wood, gardenPalette, 0).pixels,
    pigment.pixels,
  );
});

test("paper pigment is repeatable and translucent so it preserves the drawing underneath", async () => {
  const { paperPigment } = await import("./tree-materials.ts");
  const paper = paperPigment();
  assert.equal(paper.pixels.length, paper.width * paper.height * 4);
  assert.deepEqual(paperPigment(), paper);
  const alpha = paper.pixels.filter((_, i) => i % 4 === 3);
  assert.ok(Math.max(...alpha) < 70);
  assert.ok(new Set(alpha).size > 10);
});

test("authored tuft silhouettes differ and keep their painted marks attached when turned", () => {
  const shapes = ["crest", "open", "swept", "drooping"] as const;
  const drawings = shapes.map((shape) => needleTuft({ ...spray, shape }));
  assert.equal(
    new Set(drawings.map((d) => JSON.stringify(d))).size,
    shapes.length,
  );
  for (const shape of shapes) {
    const before = needleTuft({ ...spray, shape });
    const after = needleTuft({
      ...spray,
      shape,
      origin: { x: 50, y: 60 },
      angle: spray.angle + Math.PI / 2,
    });
    before.forEach((needle, i) => {
      for (const field of ["outline", "highlight"] as const)
        needle[field].forEach((p, j) => {
          assert.ok(
            Math.hypot(p.x - spray.origin.x, p.y - spray.origin.y) <=
              spray.length * 2,
          );
          const q = after[i][field][j];
          assert.ok(
            Math.hypot(q.x - (50 - (p.y - 30)), q.y - (60 + (p.x - 20))) < 1e-8,
          );
        });
    });
  }
});

test("juniper foliage carries small leaves along branching shoots instead of a single radial fan", () => {
  const marks = needleTuft({ ...spray, shape: "crest" });
  const leaves = marks.filter((mark) => mark.fine);
  assert.ok(leaves.length > 60);
  const positions = new Set(
    leaves.map(
      (leaf) =>
        `${leaf.outline[0].x.toFixed(1)},${leaf.outline[0].y.toFixed(1)}`,
    ),
  );
  assert.ok(positions.size > 40);
  for (const leaf of leaves) {
    const xs = leaf.outline.map((p) => p.x),
      ys = leaf.outline.map((p) => p.y);
    assert.ok(
      Math.hypot(
        Math.max(...xs) - Math.min(...xs),
        Math.max(...ys) - Math.min(...ys),
      ) <
        spray.length * 0.5,
    );
  }
  assert.deepEqual(needleTuft({ ...spray, shape: "crest" }), marks);
});

test("juniper scales remain compact around the shoot instead of protruding as long needles", () => {
  for (const shape of ["crest", "open", "swept", "drooping"] as const) {
    const leaves = needleTuft({ ...spray, shape }).filter((mark) => mark.fine);
    for (const leaf of leaves) {
      assert.ok(
        Math.hypot(
          leaf.shadeTo.x - leaf.shadeFrom.x,
          leaf.shadeTo.y - leaf.shadeFrom.y,
        ) <
          spray.length * 0.18,
      );
    }
  }
});

test("awl foliage has fine pointed leaves with narrower tips than shoulders", () => {
  const leaves = needleTuft({
    ...spray,
    shape: "crest",
    leafForm: "awl",
  }).filter((mark) => mark.fine);
  assert.ok(leaves.length > 80);
  for (const leaf of leaves) {
    const dx = leaf.shadeTo.x - leaf.shadeFrom.x;
    const dy = leaf.shadeTo.y - leaf.shadeFrom.y;
    const length = Math.hypot(dx, dy);
    const projections = leaf.outline.map((p) => ({
      along:
        ((p.x - leaf.shadeFrom.x) * dx + (p.y - leaf.shadeFrom.y) * dy) /
        length,
      across:
        (-(p.x - leaf.shadeFrom.x) * dy + (p.y - leaf.shadeFrom.y) * dx) /
        length,
    }));
    const width =
      Math.max(...projections.map((p) => p.across)) -
      Math.min(...projections.map((p) => p.across));
    assert.ok(
      length / width > 2.8,
      "leaves remain slender rather than rounded scales",
    );
    const shoulder = Math.max(
      ...projections
        .filter((p) => p.along < length * 0.55)
        .map((p) => Math.abs(p.across)),
    );
    const tip = Math.max(
      ...projections
        .filter((p) => p.along > length * 0.75)
        .map((p) => Math.abs(p.across)),
    );
    assert.ok(tip < shoulder * 0.65);
  }
});

test("awl sprays vary by identity while preserving their marks when moved", () => {
  const source = {
    ...spray,
    shape: "swept" as const,
    leafForm: "awl" as const,
  };
  const before = needleTuft(source);
  assert.deepEqual(needleTuft(source), before);
  assert.notDeepEqual(needleTuft({ ...source, id: "another-spray" }), before);
  const moved = needleTuft({
    ...source,
    origin: { x: 50, y: 60 },
    angle: source.angle + Math.PI / 2,
  });
  before.forEach((mark, i) =>
    mark.outline.forEach((p, j) => {
      const q = moved[i].outline[j];
      assert.ok(
        Math.hypot(q.x - (50 - (p.y - 30)), q.y - (60 + (p.x - 20))) < 1e-8,
      );
      assert.ok(
        Math.hypot(p.x - spray.origin.x, p.y - spray.origin.y) <=
          spray.length * 2,
      );
    }),
  );
});
