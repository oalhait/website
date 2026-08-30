import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ISLAND_POLYGON, POND_POLYGON, RainPond } from './pond-model.mjs';
import { paintPond, paintRain } from './water-renderer.mjs';

const image = Object.freeze({ name: 'painted-pond' });

function canvasRecorder() {
  const commands = [];
  const stack = [];
  let path = [];
  let clips = [];
  const context = {};
  const record = (name, args = []) => {
    commands.push({ name, args, clips: [...clips], path: [...path] });
  };
  for (const name of ['clearRect', 'drawImage', 'stroke']) {
    context[name] = (...args) => record(name, args);
  }
  for (const name of ['moveTo', 'lineTo', 'ellipse', 'closePath']) {
    context[name] = (...args) => {
      path.push({ name, args });
      record(name, args);
    };
  }
  context.beginPath = () => {
    path = [];
    record('beginPath');
  };
  context.save = () => {
    stack.push([...clips]);
    record('save');
  };
  context.restore = () => {
    assert.ok(stack.length > 0, 'restores a saved canvas state');
    clips = stack.pop();
    record('restore');
  };
  context.clip = (rule = 'nonzero') => {
    clips = [...clips, { rule, path: [...path] }];
    record('clip', [rule]);
  };
  return { context, commands };
}

function polygonPath(polygon) {
  return [
    ...polygon.map(([x, y], index) => ({ name: index ? 'lineTo' : 'moveTo', args: [x, y] })),
    { name: 'closePath', args: [] },
  ];
}

const waterMask = {
  rule: 'evenodd',
  path: [...polygonPath(POND_POLYGON), ...polygonPath(ISLAND_POLYGON)],
};

function pondFrame(time, reducedMotion, ripples = []) {
  const recording = canvasRecorder();
  paintPond(recording.context, image, time, ripples, reducedMotion);
  return recording.commands;
}

test('clips the painted base to the pond polygon with the island cut out before drawing', () => {
  const commands = pondFrame(0, true);
  const drawing = commands.filter(command => command.name === 'drawImage');
  assert.equal(drawing.length, 1);
  assert.deepEqual(drawing[0].args, [image, 0, 0, 1672, 941]);
  assert.deepEqual(drawing[0].clips, [waterMask]);
  assert.ok(commands.findIndex(command => command.name === 'clip') < commands.indexOf(drawing[0]));
  assert.deepEqual(commands.at(-1).clips, []);
});

test('keeps the full painting as the base and animates reflection bands only without reduced motion', () => {
  const still = [0, 3].map(time => pondFrame(time, true).filter(command => command.name === 'drawImage'));
  assert.equal(still[0].length, 1);
  assert.deepEqual(still[0], still[1]);
  const moving = [0, 3].map(time => pondFrame(time, false).filter(command => command.name === 'drawImage'));
  assert.ok(moving[0].length > 1);
  assert.equal(moving[0].length, moving[1].length);
  assert.deepEqual(moving[0][0], still[0][0]);
  assert.deepEqual(moving[1][0], still[0][0]);
  assert.notDeepEqual(moving[0].slice(1).map(command => command.args), moving[1].slice(1).map(command => command.args));
  for (const frame of moving) {
    for (const command of frame) assert.deepEqual(command.clips, [waterMask]);
  }
});

test('renders rain impact rings at their model positions inside the water mask', () => {
  const pond = new RainPond({ dropCount: 0 });
  assert.equal(pond.splash(400, 800, { source: 'rain' }), true);
  pond.tick(0.05);
  const commands = pondFrame(pond.time, true, pond.ripples);
  const ellipses = commands.filter(command => command.name === 'ellipse');
  const strokes = commands.filter(command => command.name === 'stroke');
  assert.equal(ellipses.length, 2);
  assert.deepEqual(ellipses[0].args.slice(0, 2), [400, 800]);
  assert.deepEqual(ellipses[1].args.slice(0, 2), [400, 801.3]);
  assert.ok(strokes.length >= 2);
  for (const command of strokes) assert.deepEqual(command.clips, [waterMask]);
  assert.equal(commands.filter(command => command.name === 'drawImage').length, 1);
});

test('displaces only the pointer ripple patch within both the local ellipse and water mask', () => {
  const pond = new RainPond({ dropCount: 0 });
  assert.equal(pond.splash(400, 800), true);
  pond.tick(0.05);
  const ripple = pond.ripples[0];
  assert.ok(ripple.radius > 2);
  const commands = pondFrame(pond.time, true, pond.ripples);
  const drawing = commands.filter(command => command.name === 'drawImage');
  assert.equal(drawing.length, 2);
  const patch = drawing[1];
  assert.equal(patch.clips.length, 2);
  assert.deepEqual(patch.clips[0], waterMask);
  assert.equal(patch.clips[1].rule, 'nonzero');
  assert.equal(patch.clips[1].path.length, 1);
  assert.equal(patch.clips[1].path[0].name, 'ellipse');
  assert.deepEqual(patch.clips[1].path[0].args.slice(0, 3), [400, 800, ripple.radius]);
  assert.equal(patch.args[1], 400 - ripple.radius);
  assert.notEqual(patch.args[5], patch.args[1]);
  assert.equal(patch.args[3], ripple.radius * 2);
  assert.equal(patch.args[7], patch.args[3]);
  for (const command of commands.filter(command => command.name === 'stroke')) {
    assert.deepEqual(command.clips, [waterMask]);
  }
});

test('clears rain without drawing paths when reduced motion is requested', () => {
  const { context, commands } = canvasRecorder();
  paintRain(context, [{ x: 400, y: 800, length: 20, opacity: 0.2, depth: 0.5 }], true);
  assert.deepEqual(commands.map(({ name, args }) => ({ name, args })), [
    { name: 'clearRect', args: [0, 0, 1672, 941] },
  ]);
});

test('ends every painted rain streak at the current model drop position', () => {
  const drops = [
    { x: 400, y: 800, length: 20, opacity: 0.2, depth: 0.5 },
    { x: 900, y: 620, length: 13, opacity: 0.1, depth: 0.1 },
  ];
  const { context, commands } = canvasRecorder();
  paintRain(context, drops, false);
  const strokes = commands.filter(command => command.name === 'stroke');
  assert.equal(strokes.length, drops.length);
  for (const [index, drop] of drops.entries()) {
    assert.deepEqual(strokes[index].path, [
      { name: 'moveTo', args: [drop.x + drop.length * 0.08, drop.y - drop.length] },
      { name: 'lineTo', args: [drop.x, drop.y] },
    ]);
  }
});

test('clears the complete canvas before each new pond or rain frame', () => {
  const { context, commands } = canvasRecorder();
  const pond = new RainPond({ dropCount: 1, random: () => 0.5 });
  pond.splash(400, 800);
  for (const reducedMotion of [false, true]) {
    for (const paint of [
      () => paintPond(context, image, 0, pond.ripples, reducedMotion),
      () => paintRain(context, pond.drops, reducedMotion),
    ]) {
      const start = commands.length;
      paint();
      assert.equal(commands[start].name, 'clearRect');
      assert.deepEqual(commands[start].args, [0, 0, 1672, 941]);
      assert.deepEqual(commands[start].clips, []);
    }
  }
});

test('uses positive ellipse radii even at the initial zero-radius impact', () => {
  const commands = pondFrame(0, true, [{
    x: 400, y: 800, age: 0, duration: 2, radius: 0, strength: 1, source: 'rain',
  }]);
  const ellipses = commands.filter(command => command.name === 'ellipse');
  assert.equal(ellipses.length, 2);
  for (const command of ellipses) {
    assert.ok(command.args[2] > 0);
    assert.ok(command.args[3] > 0);
    assert.ok(command.args.every(Number.isFinite));
  }
});
