import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildComparison, verifyComparison } from './benchmark.mjs';

const nativePath = 'output/helios-parity/native-baseline/patched.json';
const outputPath = 'output/helios-parity/comparison.json';

test('the generated comparison preserves topology, attachment, and independent expansion contracts', async () => {
  const comparison = JSON.parse(await readFile(outputPath, 'utf8'));
  assert.equal(verifyComparison(comparison), true);
});

test('a broken attachment fixture fails the contract checks', async () => {
  const comparison = JSON.parse(await readFile(outputPath, 'utf8'));
  comparison.cases[0].frames[0].native.attachmentSeparationDegrees[0][0] = 90;
  assert.throws(() => verifyComparison(comparison), /120-degree attachment contract/);
});

test('a corrupted centerline fixture fails the mature-length tolerance', async () => {
  const comparison = JSON.parse(await readFile(outputPath, 'utf8'));
  comparison.cases[0].frames.at(-1).native.centerlineMillimeters = 10;
  assert.throws(() => verifyComparison(comparison), /mature centerline tolerance/);
});

test('an out-of-range fraction fixture fails the expansion contract', async () => {
  const comparison = JSON.parse(await readFile(outputPath, 'utf8'));
  comparison.cases[0].frames[0].native.stemFractions[0] = 1.1;
  assert.throws(() => verifyComparison(comparison), /out-of-range expansion fraction/);
});

test('the comparator rebuilds the same normalized result from the supplied native input', async () => {
  const expected = JSON.parse(await readFile(outputPath, 'utf8'));
  const rebuilt = await buildComparison(nativePath);
  assert.deepEqual(rebuilt, expected);
});

test('the persisted comparison can be read back after the run', async () => {
  const bytes = await readFile(outputPath);
  assert.ok(bytes.length > 0);
  assert.equal(JSON.parse(bytes).native.sourceKind, 'supplied-native-export');
});
