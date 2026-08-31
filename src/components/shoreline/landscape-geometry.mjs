import { BufferGeometry, Color, Float32BufferAttribute, SphereGeometry } from 'three';
import { seededRandom, shorelineZ } from './shoreline-model.mjs';

const smoothstep = (low, high, value) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};

export function buildBankGeometry() {
  const positions = [], colors = [], uvs = [], indices = [];
  const silt = new Color('#484d3d');
  const moss = new Color('#73764f');
  const shadow = new Color('#46503c');
  const columns = 180;
  const rows = 56;
  for (let row = 0; row <= rows; row++) {
    const behind = Math.pow(row / rows, 1.7) * 42;
    for (let column = 0; column <= columns; column++) {
      const x = -45 + column * 0.5;
      const z = shorelineZ(x) - behind;
      const rise = 1 - Math.exp(-behind * 1.65);
      const hummock = Math.sin(x * 0.32 + 0.5) * Math.cos(z * 0.43) * 0.055;
      const y = -0.052 + rise * (0.28 + hummock)
        + Math.sin(x * 1.25 + z * 1.7) * Math.sin(z * 1.9) * Math.min(behind * 0.025, 0.028);
      const mossEdge = 0.45 + Math.sin(x * 0.85) * 0.18 + Math.sin(x * 2.5) * 0.045;
      const mossCover = smoothstep(mossEdge * 0.4, mossEdge + 0.55, behind);
      const wash = 0.5 + Math.sin(x * 0.73 + z * 1.12) * Math.sin(x * 0.29 - z * 0.8) * 0.5;
      const color = silt.clone().lerp(moss, mossCover * 0.82).lerp(shadow, wash * 0.2);
      positions.push(x, y, z);
      colors.push(color.r, color.g, color.b);
      uvs.push(column / columns, row / rows);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  return geometry;
}

export function createRockLayout(seed = 107) {
  const random = seededRandom(seed);
  const rocks = [];
  const clusters = [[-27, 5, 0.8], [-18, 6, 1.2], [-10, 5, 0.95], [-3.2, 7, 1.35], [5.4, 6, 1.1], [15.5, 5, 1.15], [26, 5, 1.35]];
  for (const [center, count, spread] of clusters) {
    for (let index = 0; index < count; index++) {
      const x = center + (random() - 0.5) * spread * 2;
      const width = 0.19 + random() ** 1.5 * 0.63;
      rocks.push({
        x,
        z: shorelineZ(x) + (random() - 0.35) * 0.62,
        width,
        depth: width * (0.5 + random() * 0.36),
        height: width * (0.19 + random() * 0.16),
        rotation: random() * Math.PI,
        seed: Math.floor(random() * 4294967296),
        hero: false,
      });
    }
  }
  rocks.push(
    { x: -3, z: shorelineZ(-3) + 1, width: 1.85, depth: 1.13, height: 0.43, rotation: -0.32, seed: 947, hero: true },
    { x: 5, z: shorelineZ(5) + 0.4, width: 1.5, depth: 0.92, height: 0.35, rotation: 0.45, seed: 123, hero: true },
  );
  return rocks;
}

export function buildRockGeometry(rock) {
  const geometry = new SphereGeometry(1, 32, 18);
  const position = geometry.getAttribute('position');
  const colors = [];
  const random = seededRandom(rock.seed);
  const phase = random() * Math.PI * 2;
  const shadow = new Color('#39483e');
  const light = new Color('#858d75');
  const ochre = new Color('#6c7052');
  for (let index = 0; index < position.count; index++) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const contour = 1 + Math.sin(x * 4.3 + z * 3.2 + phase) * 0.075
      + Math.sin(x * 7.2 - y * 3.1 + phase * 0.7) * 0.035;
    const height = Math.pow((y + 1) * 0.5, 0.82) * (rock.height + 0.08) - 0.08;
    position.setXYZ(index, x * rock.width * 0.5 * contour, height, z * rock.depth * 0.5 * contour);
    const pigment = 0.5 + Math.sin(x * 5 + z * 4 + phase) * Math.sin(y * 3 - z * 2) * 0.5;
    const color = shadow.clone().lerp(light, smoothstep(-0.5, 1, y) * 0.68 + pigment * 0.12)
      .lerp(ochre, smoothstep(0.05, 0.9, y) * pigment * 0.28);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function buildHillGeometry(layer) {
  const shoulders = [
    [[-62, 20, 2.7], [-20, 14, 3.8], [18, 18, 2.5], [63, 25, 3.0]],
    [[-58, 20, 3.1], [-6, 16, 4.6], [42, 22, 3.6], [79, 21, 2.6]],
    [[-57, 24, 4.3], [-21, 18, 2.7], [22, 19, 4.7], [71, 24, 2.9]],
  ][layer];
  const positions = [], uvs = [], indices = [];
  const segments = 240;
  for (let index = 0; index <= segments; index++) {
    const x = -90 + index * 180 / segments;
    const top = 1.6 + layer * 0.65 + shoulders.reduce((height, [center, width, rise]) => (
      height + rise * Math.exp(-(((x - center) / width) ** 2))
    ), 0);
    const z = -48 - layer * 14;
    positions.push(x, -0.5, z, x, top, z);
    uvs.push(index / segments, 0, index / segments, 1);
    if (index < segments) {
      const a = index * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
