export function isPondPoint(
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const nx = x / width;
  const ny = y / height;
  const waterline = width < 700 ? 0.61 : 0.55;
  const island = ((nx - 0.5) / 0.22) ** 2 + ((ny - 0.78) / 0.14) ** 2 < 1;
  const foregroundBench = nx > 0.78 && ny > 0.7;
  return ny > waterline && ny < 0.97 && !island && !foregroundBench;
}

export function randomPondPoint(
  width: number,
  height: number,
  random: () => number = Math.random,
) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const x = random() * width;
    const y = height * (0.56 + random() * 0.39);
    if (isPondPoint(x, y, width, height)) return { x, y };
  }
  return { x: width * 0.18, y: height * 0.78 };
}

export function frameDelta(currentTime: number, previousTime: number) {
  return Math.max(0, Math.min((currentTime - previousTime) / 1000, 0.04));
}
