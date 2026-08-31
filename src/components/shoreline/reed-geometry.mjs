import { Box3, BufferGeometry, Color, CubicBezierCurve3, Float32BufferAttribute, Sphere, Vector3 } from 'three';
import { seededRandom } from './shoreline-model.mjs';

const SAMPLES = 26;
const OLIVE = new Color('#62664c');
const SLATE = new Color('#586b68');
const INK = new Color('#303d39');
const SUNLIT = new Color('#939777');

function appendRibbon(mesh, { curve, width, leaf, basal = false, facing, color, root, offset, anchorFlex = 0 }) {
  const firstVertex = mesh.position.length / 3;
  const normal = new Vector3(Math.sin(facing) * 0.65, 0, Math.cos(facing));

  for (let sample = 0; sample < SAMPLES; sample++) {
    const t = sample / (SAMPLES - 1);
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const twist = Math.sin(t * Math.PI) * 0.2;
    const side = tangent.clone().cross(normal).normalize().applyAxisAngle(tangent, twist);
    if (!leaf && sample === 0) side.set(Math.cos(facing), 0, -Math.sin(facing));
    const taper = basal
      ? (0.45 + 1.8 * t) * Math.pow(1 - t, 1.1) / 0.68
      : leaf
        ? Math.pow(Math.sin(Math.PI * t), 0.85) * (1 - t * 0.62)
        : Math.pow(1 - t, 0.7);
    const ribbonWidth = sample === SAMPLES - 1 ? 0 : width * taper;
    const flex = anchorFlex + (1 - anchorFlex) * Math.pow(t, leaf ? 0.85 : 1.5);

    for (let across = 0; across < 3; across++) {
      const u = across / 2;
      const vertex = point.clone().addScaledVector(side, (u - 0.5) * ribbonWidth);
      if (across === 1) vertex.addScaledVector(normal, ribbonWidth * 0.08);
      const pigment = color.clone().lerp(SUNLIT, across === 1 ? 0.13 : 0.015);
      pigment.multiplyScalar(0.82 + t * 0.18);
      mesh.position.push(vertex.x + offset.x, vertex.y, vertex.z + offset.z);
      mesh.uv.push(u, t);
      mesh.color.push(pigment.r, pigment.g, pigment.b);
      mesh.flex.push(flex);
      mesh.root.push(root.x + offset.x, root.y, root.z + offset.z);
    }

    if (sample === SAMPLES - 1) continue;
    for (let across = 0; across < 2; across++) {
      const vertex = firstVertex + sample * 3 + across;
      mesh.index.push(vertex, vertex + 3, vertex + 1, vertex + 1, vertex + 3, vertex + 4);
    }
  }
}

function appendClump(mesh, clump) {
  const random = seededRandom(clump.seed);
  const culms = 12 + Math.floor(random() * 7);
  const basalCulms = Math.round(culms * 0.68);
  const tone = Math.max(0, Math.min(1, clump.tone));
  const clumpColor = OLIVE.clone().lerp(SLATE, tone);
  const offset = { x: clump.x, z: clump.z };

  for (let culm = 0; culm < culms; culm++) {
    const rootAngle = random() * Math.PI * 2;
    const radius = Math.sqrt(random()) * clump.spread;
    const root = new Vector3(Math.cos(rootAngle) * radius, 0, Math.sin(rootAngle) * radius * 0.8);
    const basal = culm < basalCulms;
    const height = clump.height * (basal ? 0.58 + random() * 0.65 : 0.65 + random() * 0.43);
    const bearing = (random() - 0.5) * 1.8;
    const direction = new Vector3(Math.cos(bearing), 0, Math.sin(bearing));
    if (basal) {
      const flow = (clump.lean < -0.1 ? -1 : 1) * (random() < 0.15 ? -1 : 1);
      const reach = flow * height * (0.55 + Math.abs(clump.lean) * 0.25 + random() * 0.32);
      const blade = new CubicBezierCurve3(
        root.clone(),
        root.clone().add(new Vector3(direction.x * reach * 0.09, height * 0.65, direction.z * reach * 0.09)),
        root.clone().add(new Vector3(direction.x * reach * 0.64, height * (1.25 + random() * 0.2), direction.z * reach * 0.64)),
        root.clone().add(new Vector3(direction.x * reach, height * (0.68 + random() * 0.2), direction.z * reach)),
      );
      appendRibbon(mesh, {
        curve: blade,
        width: 0.045 + random() * 0.045,
        leaf: false,
        basal: true,
        facing: (random() - 0.5) * 1.4,
        color: clumpColor.clone().lerp(INK, 0.08 + random() * 0.32),
        root,
        offset,
      });
      continue;
    }
    const bend = height * (0.11 + clump.lean * (0.3 + random() * 0.23));
    const stem = new CubicBezierCurve3(
      root.clone(),
      root.clone().add(new Vector3(direction.x * bend * 0.06, height * 0.43, direction.z * bend * 0.08)),
      root.clone().add(new Vector3(direction.x * bend * 0.42, height * 0.9, direction.z * bend * 0.35)),
      root.clone().add(new Vector3(direction.x * bend, height, direction.z * bend)),
    );
    const stemColor = clumpColor.clone().lerp(INK, 0.14 + random() * 0.36);
    const stemWidth = 0.012 + random() * 0.011;
    const facing = (random() - 0.5) * 1.2;
    appendRibbon(mesh, { curve: stem, width: stemWidth, leaf: false, facing, color: stemColor, root, offset });
    appendRibbon(mesh, { curve: stem, width: stemWidth * 0.65, leaf: false, facing: facing + Math.PI / 2, color: stemColor, root, offset });

    const leaves = 3 + Math.floor(random() * 3);
    const firstNode = 0.2 + random() * 0.09;
    const nodeSpan = 0.48 + random() * 0.09;
    for (let leaf = 0; leaf < leaves; leaf++) {
      const node = firstNode + leaf / (leaves - 1) * nodeSpan + (random() - 0.5) * 0.045;
      const anchor = stem.getPoint(node);
      const stemTangent = stem.getTangent(node);
      const towardWater = random() > 0.28;
      const leafBearing = bearing + (towardWater ? 0 : Math.PI) + (random() - 0.5) * 1.5;
      const reach = new Vector3(Math.cos(leafBearing), 0, Math.sin(leafBearing));
      const length = height * (0.32 + random() * 0.37) * (towardWater ? 1.1 : 0.82) * (1.08 - node * 0.32);
      const lift = length * (0.32 + random() * 0.17);
      const drop = length * (0.12 + random() * 0.23);
      const leafCurve = new CubicBezierCurve3(
        anchor,
        anchor.clone().addScaledVector(stemTangent, length * 0.2).addScaledVector(reach, length * 0.16),
        anchor.clone().addScaledVector(reach, length * 0.66).add(new Vector3(0, lift, 0)),
        anchor.clone().addScaledVector(reach, length).add(new Vector3(0, -drop, 0)),
      );
      const width = (0.025 + random() * 0.05) * (1 - node * 0.18);
      const color = clumpColor.clone().lerp(INK, random() * 0.35);
      appendRibbon(mesh, {
        curve: leafCurve,
        width,
        leaf: true,
        facing: facing + (random() - 0.5) * 0.9,
        color,
        root,
        offset,
        anchorFlex: Math.pow(node, 1.5),
      });
    }
  }
}

export function buildReedGeometry(clumps) {
  const mesh = { position: [], uv: [], color: [], flex: [], root: [], index: [] };
  for (const clump of clumps) appendClump(mesh, clump);

  const geometry = new BufferGeometry();
  for (const [name, itemSize] of Object.entries({ position: 3, uv: 2, color: 3, flex: 1, root: 3 })) {
    geometry.setAttribute(name, new Float32BufferAttribute(mesh[name], itemSize));
  }
  geometry.setIndex(mesh.index);
  geometry.computeVertexNormals();
  if (clumps.length) {
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  } else {
    geometry.boundingBox = new Box3(new Vector3(), new Vector3());
    geometry.boundingSphere = new Sphere(new Vector3(), 0);
  }
  return geometry;
}
