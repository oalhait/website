import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterMarks } from './print-marks.mjs';

const bankY = x => x < 370 ? 594 : x < 440 ? 594 - (x - 370) * 0.55 : 558;
const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;

test('water texture contains fifteen hundred independent dark and light brush marks', () => {
  const { dark, light } = createWaterMarks();
  assert.equal(dark.length, 900);
  assert.equal(light.length, 600);
  assert.equal(dark.length + light.length, 1500);
  assert.equal(new Set([...dark, ...light]).size, 1500);
  assert.ok(new Set([...dark, ...light].map(mark => `${mark.x},${mark.y}`)).size > 1490);
});

test('every complete stroke stays within the authored water intervals and brush size bounds', () => {
  for (const seed of [0, 41, 52, -73, 1.25, Number.MAX_VALUE]) {
    const groups = createWaterMarks(seed);
    for (const mark of [...groups.dark, ...groups.light]) {
      for (const field of ['x', 'y', 'length', 'width', 'opacity']) assert.ok(Number.isFinite(mark[field]));
      const left = mark.x - mark.width / 2;
      const right = mark.x + mark.length + mark.width / 2;
      assert.ok(left >= 140 && right <= 670);
      assert.ok(mark.y >= 550 && mark.y <= 663);
      assert.ok(mark.y - mark.width / 2 >= Math.max(bankY(left), bankY(right)));
      assert.ok(mark.y + mark.width / 2 <= 663);
      assert.ok(mark.length >= 0.8 && mark.length <= 8);
      assert.ok(mark.width >= 0.25 && mark.width <= 1.4);
      assert.ok(mark.opacity >= 0.18 && mark.opacity <= 0.55);
    }
  }
});

test('most brush marks are short with only occasional longer horizontal accents', () => {
  const groups = createWaterMarks();
  const marks = [...groups.dark, ...groups.light];
  const longer = marks.filter(mark => mark.length > 5);
  assert.ok(longer.length > 0 && longer.length < marks.length * .08);
  assert.ok(average(marks.map(mark => mark.length)) < 3);
});

test('dark marks concentrate near the left bank while light marks favor the lower water', () => {
  const { dark, light } = createWaterMarks();
  const depth = mark => (mark.y - bankY(mark.x)) / (663 - bankY(mark.x));
  assert.ok(average(dark.map(mark => mark.x)) < average(light.map(mark => mark.x)) - 50);
  assert.ok(dark.filter(mark => mark.x < 370).length > dark.length * 0.55);
  assert.ok(average(dark.map(depth)) < 0.4);
  assert.ok(average(light.map(depth)) > 0.7);
});

test('seeded marks are reproducible, vary with the seed, and do not share mutable output', () => {
  const original = createWaterMarks();
  assert.deepEqual(original, createWaterMarks(41));
  assert.deepEqual(original, createWaterMarks(undefined));
  assert.deepEqual(original, createWaterMarks(41 + 4294967296));
  assert.notDeepEqual(original, createWaterMarks(42));
  const changed = createWaterMarks();
  changed.dark[0].x = -1;
  changed.light.length = 0;
  assert.deepEqual(createWaterMarks(), original);
});

test('invalid seeds throw a descriptive error instead of silently changing the texture', () => {
  for (const seed of [NaN, Infinity, -Infinity, '41', null, {}, []]) {
    assert.throws(() => createWaterMarks(seed), { name: 'RangeError', message: /seed.*finite number/i });
  }
});
