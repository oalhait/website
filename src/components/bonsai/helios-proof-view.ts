export type HeliosPoint = [number, number, number];
export type HeliosLeaf = {
  slot: number;
  leaflet: number;
  base: HeliosPoint;
  direction: HeliosPoint;
  fraction: number;
  area: number;
  faces: HeliosPoint[][];
};
export type HeliosNode = {
  index: number;
  age: number;
  stemFraction: number;
  radius: number;
  visiblePetioles: number;
  centerline: HeliosPoint[];
  petioles: { centerline: HeliosPoint[]; radius: number }[];
  leaves: HeliosLeaf[];
};
export type HeliosFrame = {
  day: number;
  shoots: { id: number; type: string; nodes: HeliosNode[] }[];
};
export type HeliosProof = {
  upstream: string;
  variant: string;
  units: string;
  cases: { name: string; seed: number; frames: HeliosFrame[] }[];
};

export function projectHeliosPoint(point: HeliosPoint, yaw: number, elevation: number) {
  const a = (yaw * Math.PI) / 180;
  const b = (elevation * Math.PI) / 180;
  const [x, y, z] = point;
  const depth = -x * Math.sin(a) + y * Math.cos(a);
  return [
    x * Math.cos(a) + y * Math.sin(a),
    depth * Math.sin(b) - z * Math.cos(b),
    depth * Math.cos(b) + z * Math.sin(b),
  ];
}

export function measureHeliosFrame(frame: HeliosFrame) {
  const nodes = frame.shoots.flatMap(s => s.nodes);
  const leaves = nodes.flatMap(n => n.leaves);
  return {
    shoots: frame.shoots.length,
    nodes: nodes.length,
    leaves: leaves.length,
    length: nodes.reduce((sum, n) => sum + n.centerline.slice(1).reduce((length, end, i) => {
      const start = n.centerline[i];
      return length + Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
    }, 0), 0),
    area: leaves.reduce((sum, l) => sum + l.area, 0),
    expandingLeaves: leaves.filter(l => l.fraction < 1).length,
  };
}
