import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createPlantModel, advancePlantModel, nodeLeafSites } from '@plant-genesis/core';

export const nativeRevision = 'da5103dfca17977ddd887abf8bd63ae5d58b4a8a';
export const frameDays = [0, 2, 4, 8, 16, 32];
export const nodeCap = 12;
export const tolerances = {
  centerlineMillimeters: 0.001,
  fraction: 0.000001,
  attachmentDegrees: 0.001,
};

const cases = [
  {
    id: 'ordinary-scale',
    nativeName: 'ordinary',
    internodeMillimeters: 0.75,
    leafLengthMillimeters: 2,
    leafForm: 'scale',
    leafWidthMillimeters: 0.28,
  },
  {
    id: 'awl',
    nativeName: 'whip',
    internodeMillimeters: 2.4,
    leafLengthMillimeters: 3,
    leafForm: 'awl',
    leafWidthMillimeters: 0.13,
  },
];

const hashFile = (value) => createHash('sha256').update(value).digest('hex');
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const vectorDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const vectorAngle = (a, b) => {
  const magnitude = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z);
  if (magnitude === 0) return Number.NaN;
  const cosine = (a.x * b.x + a.y * b.y + a.z * b.z) / magnitude;
  return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
};
const nativeVector = (v) => ({ x: v[0], y: v[1], z: v[2] });
const round = (value, digits = 6) => Number(value.toFixed(digits));
const unitVector = (v) => {
  const magnitude = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / magnitude, y: v.y / magnitude, z: v.z / magnitude };
};
const projectPerpendicular = (v, axis) => {
  const unitAxis = unitVector(axis);
  const projection = unitAxis.x * v.x + unitAxis.y * v.y + unitAxis.z * v.z;
  return {
    x: v.x - unitAxis.x * projection,
    y: v.y - unitAxis.y * projection,
    z: v.z - unitAxis.z * projection,
  };
};

function shootDefinition(spec) {
  return {
    internode: [spec.internodeMillimeters, spec.internodeMillimeters],
    radius: 0.18,
    phase: 60,
    interval: 2,
    stemRate: 0.12,
    leafRate: 0.25,
    unitNodes: [nodeCap, nodeCap],
    restDays: [0, 0],
    nextType: null,
    curvature: 0,
    upward: 0,
    leaf: {
      slots: 3,
      leaflets: 1,
      length: [spec.leafLengthMillimeters, spec.leafLengthMillimeters],
      width: spec.leafWidthMillimeters,
      form: spec.leafForm,
      petiole: 0,
      lifespan: 1000,
    },
    buds: {
      delay: [0, 0],
      threshold: [0, 0],
      apicalControl: 0,
      maxLaterals: [0, 0],
      viability: 1000,
      angle: [0, 0],
      activity: 1,
      children: [],
    },
  };
}

export function definitionFor(spec) {
  return {
    id: `helios-parity-${spec.id}-v1`,
    name: `Helios parity ${spec.id}`,
    rootType: 'shoot',
    direction: { x: 1, y: 0, z: 0 },
    optimumTemperature: 22,
    temperatureRange: 22,
    shoots: { shoot: shootDefinition(spec) },
  };
}

function attachmentAngles(vectors, axis) {
  const projected = vectors.map((vector) => projectPerpendicular(vector, axis));
  return projected.map((vector, index) =>
    round(vectorAngle(vector, projected[(index + 1) % projected.length]), 6),
  );
}

function summarizeNative(frame) {
  const shoot = frame.shoots[0];
  const nodes = shoot.nodes;
  return {
    day: frame.day,
    axisCount: frame.shoots.length,
    nodeCount: nodes.length,
    nodeAges: nodes.map((node) => node.age),
    stemFractions: nodes.map((node) => round(node.stemFraction)),
    leafFractions: nodes.map((node) => round(node.leaves[0]?.fraction ?? Number.NaN)),
    nodeCenterlineMillimeters: nodes.map((node) =>
      round(node.centerline.slice(1).reduce((total, point, index) => total + distance(point, node.centerline[index]), 0)),
    ),
    centerlineMillimeters: round(nodes.reduce(
      (total, node) => total + node.centerline.slice(1).reduce((length, point, index) => length + distance(point, node.centerline[index]), 0),
      0,
    )),
    attachmentSeparationDegrees: nodes.map((node) => {
      const first = node.centerline[0];
      const last = node.centerline.at(-1);
      const axis = { x: last[0] - first[0], y: last[1] - first[1], z: last[2] - first[2] };
      return attachmentAngles(node.leaves.map((leaf) => nativeVector(leaf.direction)), axis);
    }),
  };
}

function summarizeTypeScript(plant) {
  const axis = plant.axes[0];
  const nodes = axis.nodes;
  return {
    day: plant.day,
    axisCount: plant.axes.length,
    nodeCount: nodes.length,
    nodeAges: nodes.map((node) => plant.day - node.bornDay),
    stemFractions: nodes.map((node) => round(node.stemFraction)),
    leafFractions: nodes.map((node) => round(node.leafFraction)),
    nodeCenterlineMillimeters: nodes.map((node) => round(vectorDistance(node.start, node.end))),
    centerlineMillimeters: round(nodes.reduce((total, node) => total + vectorDistance(node.start, node.end), 0)),
    attachmentSeparationDegrees: nodes.map((node) => attachmentAngles(
      nodeLeafSites(plant, node).map((site) => site.radial),
      node.direction,
    )),
  };
}

export function simulateTypeScript(spec) {
  const definition = definitionFor(spec);
  let plant = createPlantModel(definition, 1, { maxDays: 1000, maxNodes: nodeCap, maxAxes: 300 });
  let previousDay = 0;
  const frames = [];
  for (const day of frameDays) {
    plant = advancePlantModel(plant, day - previousDay);
    frames.push(summarizeTypeScript(plant));
    previousDay = day;
  }
  return { definition, frames };
}

function frameAt(proof, name, day) {
  const specimen = proof.cases.find((entry) => entry.name === name);
  if (!specimen) throw new Error(`Native case ${name} is missing`);
  const frame = specimen.frames.find((entry) => entry.day === day);
  if (!frame) throw new Error(`Native case ${name} is missing day ${day}`);
  return frame;
}

function maxDifference(left, right) {
  return left.reduce((max, value, index) => Math.max(max, Math.abs(value - right[index])), 0);
}

function compareRows(nativeRow, typeScriptRow) {
  return {
    day: nativeRow.day,
    topology: {
      nativeAxisCount: nativeRow.axisCount,
      typeScriptAxisCount: typeScriptRow.axisCount,
      nativeNodeCount: nativeRow.nodeCount,
      typeScriptNodeCount: typeScriptRow.nodeCount,
      nodeCountDelta: typeScriptRow.nodeCount - nativeRow.nodeCount,
    },
    nodeAges: {
      native: nativeRow.nodeAges,
      typeScript: typeScriptRow.nodeAges,
      exact: JSON.stringify(nativeRow.nodeAges) === JSON.stringify(typeScriptRow.nodeAges),
    },
    stemFractions: {
      native: nativeRow.stemFractions,
      typeScript: typeScriptRow.stemFractions,
      maxAbsoluteDelta: round(maxDifference(nativeRow.stemFractions, typeScriptRow.stemFractions)),
    },
    leafFractions: {
      native: nativeRow.leafFractions,
      typeScript: typeScriptRow.leafFractions,
      maxAbsoluteDelta: round(maxDifference(nativeRow.leafFractions, typeScriptRow.leafFractions)),
    },
    centerline: {
      nativeMillimeters: nativeRow.centerlineMillimeters,
      typeScriptMillimeters: typeScriptRow.centerlineMillimeters,
      absoluteDeltaMillimeters: round(Math.abs(nativeRow.centerlineMillimeters - typeScriptRow.centerlineMillimeters)),
      nativeNodeMillimeters: nativeRow.nodeCenterlineMillimeters,
      typeScriptNodeMillimeters: typeScriptRow.nodeCenterlineMillimeters,
      maxNodeAbsoluteDeltaMillimeters: round(maxDifference(nativeRow.nodeCenterlineMillimeters, typeScriptRow.nodeCenterlineMillimeters)),
    },
    attachmentSeparationDegrees: {
      native: nativeRow.attachmentSeparationDegrees,
      typeScript: typeScriptRow.attachmentSeparationDegrees,
      maxAbsoluteDelta: round(nativeRow.attachmentSeparationDegrees.flat().reduce(
        (max, value, index) => Math.max(max, Math.abs(value - typeScriptRow.attachmentSeparationDegrees.flat()[index])),
        0,
      )),
    },
  };
}

function finiteRow(row) {
  return [
    row.day,
    row.axisCount,
    row.nodeCount,
    ...row.nodeAges,
    ...row.stemFractions,
    ...row.leafFractions,
    ...row.nodeCenterlineMillimeters,
    row.centerlineMillimeters,
    ...row.attachmentSeparationDegrees.flat(),
  ].every(Number.isFinite);
}

export function verifyComparison(comparison) {
  if (!comparison || comparison.native?.sourceKind !== 'supplied-native-export' || comparison.native?.revision !== nativeRevision || comparison.native?.variant !== 'patched') throw new Error('Native provenance is missing or mismatched');
  if (comparison.cases?.length !== cases.length) throw new Error('Expected ordinary-scale and awl cases');
  for (const result of comparison.cases) {
    if (result.frames.length !== frameDays.length) throw new Error(`${result.id} has incomplete frame coverage`);
    const nativeRows = result.frames.map((frame) => frame.native);
    const typeScriptRows = result.frames.map((frame) => frame.typeScript);
    for (let index = 0; index < nativeRows.length; index++) {
      const nativeRow = nativeRows[index];
      const typeScriptRow = typeScriptRows[index];
      if (nativeRow.day !== frameDays[index] || typeScriptRow.day !== frameDays[index]) {
        throw new Error(`${result.id} has an unexpected frame day`);
      }
      if (nativeRow.nodeCount !== typeScriptRow.nodeCount || JSON.stringify(nativeRow.nodeAges) !== JSON.stringify(typeScriptRow.nodeAges)) {
        throw new Error(`${result.id} topology or node age differs between engines`);
      }
    }
    for (const row of [...nativeRows, ...typeScriptRows]) {
      if (!finiteRow(row)) throw new Error(`${result.id} contains non-finite metrics`);
      if (row.axisCount !== 1 || row.nodeCount < 1 || row.nodeCount > nodeCap) throw new Error(`${result.id} violates nonbranching topology`);
      if (row.nodeAges.length !== row.nodeCount || row.stemFractions.length !== row.nodeCount || row.leafFractions.length !== row.nodeCount || row.nodeCenterlineMillimeters.length !== row.nodeCount || row.attachmentSeparationDegrees.length !== row.nodeCount) {
        throw new Error(`${result.id} has inconsistent metric array lengths`);
      }
      if (row.stemFractions.some((fraction) => fraction <= 0 || fraction > 1) || row.leafFractions.some((fraction) => fraction <= 0 || fraction > 1)) {
        throw new Error(`${result.id} contains an out-of-range expansion fraction`);
      }
      if (row.nodeAges.some((age, index) => !Number.isInteger(age) || age < 0 || (index > 0 && age > row.nodeAges[index - 1]))) throw new Error(`${result.id} contains invalid node age`);
      if (row.attachmentSeparationDegrees.some((angles) => angles.length !== 3 || angles.some((angle) => Math.abs(angle - 120) > tolerances.attachmentDegrees))) {
        throw new Error(`${result.id} violates 120-degree attachment contract`);
      }
    }
    for (let index = 1; index < result.frames.length; index++) {
      if (typeScriptRows[index].nodeCount < typeScriptRows[index - 1].nodeCount) throw new Error(`${result.id} node count regressed`);
    }
    const independent = result.frames.find((frame) => frame.day === 2);
    for (const row of [independent.native, independent.typeScript]) {
      if (!row.stemFractions.some((fraction) => fraction < 1) || !row.leafFractions.some((fraction, index) => fraction > row.stemFractions[index])) {
        throw new Error(`${result.id} does not show independent organ expansion`);
      }
    }
    if (result.frames.at(-1).native.nodeCount !== nodeCap || result.frames.at(-1).typeScript.nodeCount !== nodeCap) {
      throw new Error(`${result.id} did not reach the explicit node cap`);
    }
    const initialNative = nativeRows[0];
    const initialTypeScript = typeScriptRows[0];
    if (Math.abs(maxDifference(initialNative.stemFractions, initialTypeScript.stemFractions) - 0.05) > tolerances.fraction || Math.abs(maxDifference(initialNative.leafFractions, initialTypeScript.leafFractions) - 0.05) > tolerances.fraction) {
      throw new Error(`${result.id} lost its documented initial-fraction discrepancy`);
    }
    const matureNative = nativeRows.at(-1);
    const matureTypeScript = typeScriptRows.at(-1);
    const matureCenterlineDelta = Math.abs(matureNative.centerlineMillimeters - matureTypeScript.centerlineMillimeters);
    const matureNodeCenterlineDelta = maxDifference(matureNative.nodeCenterlineMillimeters, matureTypeScript.nodeCenterlineMillimeters);
    if (matureCenterlineDelta > tolerances.centerlineMillimeters || matureNodeCenterlineDelta > tolerances.centerlineMillimeters) {
      throw new Error(`${result.id} exceeds mature centerline tolerance`);
    }
    if (maxDifference(matureNative.stemFractions, matureTypeScript.stemFractions) > tolerances.fraction || maxDifference(matureNative.leafFractions, matureTypeScript.leafFractions) > tolerances.fraction) {
      throw new Error(`${result.id} exceeds mature fraction tolerance`);
    }
  }
  return true;
}

export async function buildComparison(nativePath) {
  const nativeBytes = await readFile(nativePath);
  const proof = JSON.parse(nativeBytes);
  const comparisonCases = cases.map((spec) => {
    const typeScript = simulateTypeScript(spec);
    const native = frameDays.map((day) => summarizeNative(frameAt(proof, spec.nativeName, day)));
    return {
      id: spec.id,
      inputs: {
        internodeMillimeters: spec.internodeMillimeters,
        leafLengthMillimeters: spec.leafLengthMillimeters,
        leafForm: spec.leafForm,
        radiusMillimeters: 0.18,
        attachmentSlots: 3,
        phyllochronDays: 2,
        stemRatePerDay: 0.12,
        leafRatePerDay: 0.25,
        initialFraction: { native: 0.1, typeScript: 0.05, subsequentNative: 0.01, subsequentTypeScript: 0.05 },
        nodeCap,
      },
      frames: frameDays.map((day, index) => ({
        day,
        native: native[index],
        typeScript: typeScript.frames[index],
        agreement: compareRows(native[index], typeScript.frames[index]),
      })),
    };
  });
  const comparison = {
    version: 1,
    units: { length: 'mm', fractions: 'unit interval', age: 'model days', angles: 'degrees' },
    native: {
      sourceKind: 'supplied-native-export',
      sourcePath: nativePath,
      revision: proof.upstream,
      variant: proof.variant,
      sha256: hashFile(nativeBytes),
    },
    legacyReference: {
      sourceKind: 'preexisting-measured-source-fixture',
      sourcePath: 'output/helios-proof/patched.json',
      usedForComparison: false,
    },
    typeScript: {
      sourceKind: 'public-v3-development-api',
      module: '@plant-genesis/core',
      seed: 1,
      initialFraction: 0.05,
    },
    assumptions: [
      'Both definitions use one nonbranching shoot, twelve nodes, three leaf slots, 0.18 mm radius, 2-day phyllochron, 0.12 stem rate/day, and 0.25 leaf rate/day.',
      'Ordinary-scale and awl internode and leaf lengths are fixed to the native fixture values; all lengths are reported in millimeters.',
      'The public TypeScript API starts every node at 0.05 fraction. Native starts its base node at 0.10 and later nodes at 0.01, so fractions are measured as differences rather than forced to agree.',
      'TypeScript leaf attachment uses radial vectors from nodeLeafSites; native uses exported petiole_axis_initial vectors. Both are checked as cyclic pairwise angles.',
      'Native leaf areas and mesh facets are not compared because the public TypeScript model exposes scalar leaf fractions and lengths, not native mesh area.',
    ],
    tolerances,
    cases: comparisonCases,
  };
  verifyComparison(comparison);
  return comparison;
}

async function main() {
  const args = process.argv.slice(2);
  const getArg = (name, fallback) => {
    const index = args.indexOf(name);
    return index === -1 ? fallback : args[index + 1];
  };
  const nativePath = getArg('--native', 'output/helios-parity/native-baseline/patched.json');
  const outputPath = getArg('--output', 'output/helios-parity/comparison.json');
  const comparison = await buildComparison(nativePath);
  await mkdir(resolve(outputPath, '..'), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(comparison)}\n`);
  console.log(JSON.stringify({ output: outputPath, native: nativePath, cases: comparison.cases.map((entry) => ({ id: entry.id, frames: entry.frames.length })) }));
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
