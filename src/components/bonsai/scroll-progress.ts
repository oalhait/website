export function scrollProgress(
  top: number,
  height: number,
  viewportHeight: number,
): number {
  return height <= viewportHeight
    ? 0
    : Math.min(1, Math.max(0, -top / (height - viewportHeight)));
}
