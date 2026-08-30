export function sceneTransform(width, height) {
  const scale = Math.max(width / 1672, height / 941);
  const horizontalAnchor = width / height < 0.9 ? 0.66 : 0.5;
  return { scale, x: (width - 1672 * scale) * horizontalAnchor, y: (height - 941 * scale) / 2 };
}

export function toScreen(point, transform) {
  return { x: point.x * transform.scale + transform.x, y: point.y * transform.scale + transform.y };
}

export function toScene(point, transform) {
  return { x: (point.x - transform.x) / transform.scale, y: (point.y - transform.y) / transform.scale };
}
