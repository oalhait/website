import { seededRandom } from '../shoreline/shoreline-model.mjs';

const bankY = x => x < 370 ? 594 : x < 440 ? 594 - (x - 370) * 0.55 : 558;

export function createWaterMarks(seed = 41) {
  if (!Number.isFinite(seed)) throw new RangeError('Water mark seed must be a finite number.');
  const random = seededRandom(seed);
  const marks = (count, dark) => Array.from({ length: count }, () => {
    const length = random() < 0.03 ? 5 + random() * 3 : 0.8 + random() ** 1.5 * 4.2;
    const width = 0.25 + random() * 1.15;
    const horizontal = dark ? random() ** 2 : random();
    const x = 140 + width / 2 + horizontal * (530 - length - width);
    const upper = Math.max(bankY(x - width / 2), bankY(x + length + width / 2)) + width / 2;
    const lower = 663 - width / 2;
    const depth = dark ? random() ** 2.3 : 0.4 + Math.sqrt(random()) * 0.6;
    return { x, y: upper + (lower - upper) * depth, length, width, opacity: 0.18 + random() * 0.37 };
  });
  return { dark: marks(900, true), light: marks(600, false) };
}
