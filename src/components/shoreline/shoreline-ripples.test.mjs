import test from 'node:test';
import assert from 'node:assert/strict';
import { OrthographicCamera, PerspectiveCamera } from 'three';
import { visibleRipples } from './shoreline-ripples.mjs';

function overheadCamera() {
  const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 100);
  camera.position.set(0, 10, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

const ripple = (id, age = 0, source = 'rain', x = 0, z = 0) => ({ id, x, z, age, source, duration: 2 });

test('visibility includes a small screen-edge margin but excludes offscreen and invalid points', () => {
  const input = [
    ripple('center'), ripple('left-margin', 0, 'rain', -11.4), ripple('right-margin', 0, 'rain', 11.4),
    ripple('top-margin', 0, 'rain', 0, -11.4), ripple('bottom-margin', 0, 'rain', 0, 11.4),
    ripple('left-outside', 0, 'rain', -11.6), ripple('right-outside', 0, 'rain', 11.6),
    ripple('top-outside', 0, 'rain', 0, -11.6), ripple('bottom-outside', 0, 'rain', 0, 11.6),
    ripple('invalid-x', 0, 'rain', NaN), ripple('invalid-z', 0, 'rain', 0, Infinity),
  ];
  assert.deepEqual(visibleRipples(input, overheadCamera()).map(item => item.id), [
    'center', 'left-margin', 'right-margin', 'top-margin', 'bottom-margin',
  ]);
});

test('perspective projection excludes points behind the camera and outside its depth range', () => {
  const camera = new PerspectiveCamera(90, 1, 1, 100);
  camera.updateMatrixWorld();
  const input = [
    ripple('visible', 0, 'rain', 0, -10), ripple('distant', 0, 'rain', 0, -99),
    ripple('behind', 0, 'pointer', 0, 10), ripple('at-camera'),
    ripple('before-near', 0, 'rain', 0, -0.5), ripple('beyond-far', 0, 'rain', 0, -101),
  ];
  assert.deepEqual(visibleRipples(input, camera).map(item => item.id), ['visible', 'distant']);
});

test('visible pointer splashes retain capacity ahead of rain even when much younger', () => {
  const input = [
    ripple('old-rain', 1.8), ripple('middle-rain', 1.2), ripple('old-pointer', 0.4, 'pointer'),
    ripple('young-rain', 0.2), ripple('young-pointer', 0.01, 'pointer'),
    ripple('offscreen-pointer', 1.9, 'pointer', 100),
  ];
  assert.deepEqual(visibleRipples(input, overheadCamera(), 3).map(item => item.id), ['old-pointer', 'young-pointer', 'old-rain']);
});

test('the oldest rain survives capacity pressure and equal ages preserve input order', () => {
  const input = [ripple('young', 0.1), ripple('old-a', 1.5), ripple('middle', 0.8), ripple('old-b', 1.5)];
  assert.deepEqual(visibleRipples(input, overheadCamera(), 3).map(item => item.id), ['old-a', 'old-b', 'middle']);
  const aged = input.map(item => ({ ...item, age: item.age + 0.1 }));
  aged.push(ripple('newest'));
  assert.deepEqual(visibleRipples(aged, overheadCamera(), 3).map(item => item.id), ['old-a', 'old-b', 'middle']);
});

test('pointer-only overflow keeps the oldest splashes and preserves equal-age ordering', () => {
  const input = [ripple('young', 0.1, 'pointer'), ripple('old-a', 1, 'pointer'), ripple('old-b', 1, 'pointer')];
  assert.deepEqual(visibleRipples(input, overheadCamera(), 2).map(item => item.id), ['old-a', 'old-b']);
});

test('selection defaults to sixty-four slots and handles empty or fractional capacities', () => {
  const input = Array.from({ length: 100 }, (_, index) => ripple(index, index / 100));
  const camera = overheadCamera();
  assert.equal(visibleRipples(input, camera).length, 64);
  assert.equal(visibleRipples(input, camera, 3.8).length, 3);
  assert.equal(visibleRipples(input, camera, 0).length, 0);
  assert.equal(visibleRipples(input, camera, -1).length, 0);
  assert.equal(visibleRipples(input, camera, Infinity).length, 64);
  assert.deepEqual(visibleRipples([], camera), []);
});

test('selection returns the original ripple objects without changing the input or camera', () => {
  const input = Object.freeze([Object.freeze(ripple('young', 0.1)), Object.freeze(ripple('old', 1))]);
  const original = structuredClone(input);
  const camera = overheadCamera();
  const cameraBefore = camera.toJSON();
  const selected = visibleRipples(input, camera);
  assert.notEqual(selected, input);
  assert.equal(selected[0], input[1]);
  assert.equal(selected[1], input[0]);
  assert.deepEqual(input, original);
  assert.deepEqual(camera.toJSON(), cameraBefore);
});
