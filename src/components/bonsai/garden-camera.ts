import { sceneTransform } from "../garden/scene-space.mjs";

export function gardenCamera(width: number, height: number, progress: number) {
  const base = sceneTransform(width, height);
  const t = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const focus = t * t * (3 - 2 * t);
  const scale = base.scale * (1 + (width < 720 ? 0 : 0.16) * focus);
  const x = Math.min(
    0,
    Math.max(
      width - 1672 * scale,
      width * (width < 720 ? 0.5 : 0.56) - 916 * scale,
    ),
  );
  const y = Math.min(
    0,
    Math.max(height - 941 * scale, height * 0.55 - 540 * scale),
  );
  return {
    scale,
    x: base.x + (x - base.x) * focus,
    y: base.y + (y - base.y) * focus,
  };
}

export function gardenDetailCamera(
  width: number,
  height: number,
  focus: { x: number; y: number; extent: number },
) {
  const availableWidth = width < 720 ? width - 64 : width * 0.5;
  const availableHeight = height < 650 ? height * 0.34 : height * 0.43;
  const base = sceneTransform(width, height);
  const scale = Math.max(
    base.scale,
    Math.min(
      4,
      Math.min(availableWidth, availableHeight) / Math.max(50, focus.extent),
    ),
  );
  return {
    scale,
    x: Math.min(
      0,
      Math.max(
        width - 1672 * scale,
        width * (width < 720 ? 0.5 : 0.64) - focus.x * scale,
      ),
    ),
    y: Math.min(
      0,
      Math.max(
        height - 941 * scale,
        height * (height < 650 ? 0.69 : 0.64) - focus.y * scale,
      ),
    ),
  };
}
