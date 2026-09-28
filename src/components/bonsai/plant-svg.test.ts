import assert from 'node:assert/strict';
import { test } from 'node:test';
import { svgNumber } from './plant-svg.ts';

test('SVG attributes ignore subpixel floating point differences across JS engines', () => {
  assert.equal(svgNumber(3.396197439891479), svgNumber(3.3961974398914783));
  assert.equal(svgNumber(-0.0000000001), '0');
  assert.equal(svgNumber(0.00018), '0.00018');
  assert.equal(svgNumber(155.124561), '155.12456');
});
