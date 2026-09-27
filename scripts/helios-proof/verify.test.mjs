import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const file = process.env.HELIOS_PROOF_RESULT;
assert.ok(file, 'Set HELIOS_PROOF_RESULT to the native executable output');
const proof = JSON.parse(readFileSync(file, 'utf8'));
const frame = (name, day) => proof.cases.find(c => c.name === name).frames.find(f => f.day === day);
const degrees = vector => (Math.atan2(vector[1], vector[0]) * 180 / Math.PI + 360) % 360;
const near = (actual, expected, tolerance = 0.01) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be near ${expected}`);

for (const name of ['ordinary', 'whip']) {
  test(`${name} exports a connected centerline with the full grown length`, () => {
    const nodes = frame(name, 32).shoots[0].nodes;
    let length = 0;
    for (let n = 0; n < nodes.length; n++) {
      const points = nodes[n].centerline;
      assert.ok(points.length >= 2);
      if (n > 0) assert.deepEqual(points[0], nodes[n - 1].centerline.at(-1));
      for (let i = 1; i < points.length; i++) length += Math.hypot(...points[i].map((v, j) => v - points[i - 1][j]));
    }
    near(length, name === 'ordinary' ? 9 : 28.8);
  });

  test(`${name} keeps three distinct leaves 120 degrees apart at every node`, () => {
    for (const node of frame(name, 32).shoots[0].nodes) {
      assert.equal(node.leaves.length, 3);
      const angles = node.leaves.map(l => degrees(l.direction)).sort((a, b) => a - b);
      for (let slot = 0; slot < 3; slot++) near((angles[(slot + 1) % 3] - angles[slot] + 360) % 360, 120);
    }
  });

  test(`${name} alternates successive whorls by 60 degrees`, () => {
    const nodes = frame(name, 32).shoots[0].nodes;
    for (let n = 1; n < nodes.length; n++) {
      const phase = (degrees(nodes[n].leaves[0].direction) - degrees(nodes[n - 1].leaves[0].direction) + 360) % 360;
      near(phase, 60);
    }
  });

  test(`${name} retains leaves while hiding all petiole meshes`, () => {
    const nodes = frame(name, 32).shoots[0].nodes;
    assert.equal(nodes.length, 12);
    for (const node of nodes) {
      assert.equal(node.visiblePetioles, 0);
      for (const leaf of node.leaves) {
        assert.ok(leaf.area > 0);
        const end = node.centerline.at(-1);
        const distance = Math.hypot(...leaf.base.map((v, i) => v - end[i]));
        near(distance, 0.1, 0.0002);
      }
    }
  });

  test(`${name} expands leaves independently while producing additional immature nodes`, () => {
    const nodes = frame(name, 2).shoots[0].nodes;
    assert.ok(nodes.length > 1);
    assert.ok(nodes[0].stemFraction > 0.1 && nodes[0].stemFraction < 1);
    assert.ok(nodes[0].leaves[0].fraction > nodes[0].stemFraction);
    assert.ok(nodes.at(-1).stemFraction < nodes[0].stemFraction);
    assert.ok(frame(name, 32).shoots[0].nodes.every(n => n.stemFraction === 1 && n.leaves.every(l => l.fraction === 1)));
  });
}

test('the built-in bean uses simple and compound leaves in the same native engine', () => {
  const shoots = frame('bean', 16).shoots;
  const simple = shoots.find(s => s.type === 'unifoliate').nodes[0].leaves;
  assert.equal(simple.length, 2);
  assert.equal(new Set(simple.map(l => l.slot)).size, 2);
  const compound = shoots.find(s => s.type === 'trifoliate').nodes[0].leaves;
  assert.equal(compound.length, 3);
  assert.equal(new Set(compound.map(l => l.slot)).size, 1);
  assert.equal(new Set(compound.map(l => l.leaflet)).size, 3);
});

test('every exported growth frame has finite geometry and bounded expansion fractions', () => {
  for (const specimen of proof.cases) for (const frame of specimen.frames) for (const shoot of frame.shoots) for (const node of shoot.nodes) {
    assert.ok(node.stemFraction > 0 && node.stemFraction <= 1);
    assert.ok(node.radius > 0 && Number.isFinite(node.radius));
    const points = [...node.centerline];
    assert.equal(node.petioles.length, node.visiblePetioles);
    for (const petiole of node.petioles) {
      assert.ok(petiole.centerline.length >= 2);
      assert.ok(petiole.radius > 0 && Number.isFinite(petiole.radius));
      points.push(...petiole.centerline);
    }
    for (const leaf of node.leaves) {
      assert.ok(leaf.fraction > 0 && leaf.fraction <= 1);
      assert.ok(leaf.area > 0 && Number.isFinite(leaf.area));
      points.push(leaf.base, ...leaf.faces.flat());
    }
    assert.ok(points.every(p => p.length === 3 && p.every(Number.isFinite)));
  }
});
