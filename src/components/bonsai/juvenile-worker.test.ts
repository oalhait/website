import assert from 'node:assert/strict';
import { test } from 'node:test';
import { beanDefinition } from '@plant-genesis/core/species';
import { subscribeStudyWorker, type StudyWorker } from './juvenile-worker.ts';

test('cancelled study workers cannot replace the next run with queued results or errors', () => {
  const messages: unknown[] = [], errors: string[] = [];
  let stops = 0;
  const worker: StudyWorker = { onmessage: null, onerror: null, postMessage: message => messages.push(message), terminate: () => { stops++; } };
  const dispose = subscribeStudyWorker(worker, { definition: beanDefinition, settings: { environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: false } }, value => messages.push(value), error => errors.push(error));
  const queuedResult = worker.onmessage!, queuedError = worker.onerror!;
  queuedResult({ data: { seed: 1, frames: [], elapsedMs: 12 } } as MessageEvent);
  assert.equal(messages.length, 2);
  dispose();
  queuedResult({ data: { seed: 2, frames: [], elapsedMs: 15 } } as MessageEvent);
  queuedError({ message: 'cancelled script import' } as ErrorEvent);
  assert.equal(messages.length, 2);
  assert.deepEqual(errors, []);
  assert.equal(worker.onmessage, null);
  assert.equal(worker.onerror, null);
  assert.equal(stops, 1);
});

test('active study errors are shown and empty messages get a useful fallback', () => {
  const errors: string[] = [];
  const worker: StudyWorker = { onmessage: null, onerror: null, postMessage: () => {}, terminate: () => {} };
  subscribeStudyWorker(worker, { definition: beanDefinition, settings: { environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: false } }, () => {}, error => errors.push(error));
  worker.onerror!({ message: '' } as ErrorEvent);
  assert.equal(errors[0], 'The growth worker could not start.');
});

test('study requests preserve an optional selected-seed run configuration', () => {
  const run = { seeds: [7], ages: [0, 30, 75, 150, 300, 400, 500, 600] };
  let posted: unknown;
  const worker: StudyWorker = { onmessage: null, onerror: null, postMessage: request => { posted = request; }, terminate: () => {} };
  const dispose = subscribeStudyWorker(worker, { definition: beanDefinition, settings: { environment: 'uniform', light: 1, water: 1, temperatureC: 22, wood: false }, run }, () => {}, () => {});
  assert.deepEqual((posted as { run: typeof run }).run, run);
  dispose();
});
