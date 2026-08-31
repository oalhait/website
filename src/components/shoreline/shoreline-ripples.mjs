import { Vector3 } from 'three';

export function visibleRipples(ripples, camera, limit = 64) {
  const capacity = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 64;
  if (capacity === 0) return [];
  const projected = new Vector3();
  const cameraPoint = new Vector3();
  return ripples.filter(ripple => {
    if (!Number.isFinite(ripple.x) || !Number.isFinite(ripple.z)) return false;
    projected.set(ripple.x, 0, ripple.z);
    cameraPoint.copy(projected).applyMatrix4(camera.matrixWorldInverse);
    if (cameraPoint.z >= 0) return false;
    projected.project(camera);
    return projected.z >= -1 && projected.z <= 1
      && Math.abs(projected.x) <= 1.15 && Math.abs(projected.y) <= 1.15;
  }).sort((left, right) => Number(right.source === 'pointer') - Number(left.source === 'pointer')
    || right.age - left.age).slice(0, capacity);
}
