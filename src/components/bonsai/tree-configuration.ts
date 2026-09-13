export type TreeConfiguration = Readonly<{
  height: number;
  spread: number;
  trunkWidth: number;
  lean: number;
  fullness: number;
  needleLength: number;
  barkTexture: number;
  deadwood: number;
  foliageColor: string;
}>;
export const defaultTreeConfiguration: TreeConfiguration = {
  height: 1,
  spread: 1,
  trunkWidth: 1,
  lean: 0,
  fullness: 1,
  needleLength: 1,
  barkTexture: 0.8,
  deadwood: 1,
  foliageColor: "#b9b18a",
};
export const configurationRanges = {
  height: [0.75, 1.2],
  spread: [0.7, 1.25],
  trunkWidth: [0.6, 1.6],
  lean: [-18, 18],
  fullness: [0, 1.5],
  needleLength: [0.55, 1.6],
  barkTexture: [0, 1],
  deadwood: [0.3, 1.7],
} as const;
export function validateTreeConfiguration(input: TreeConfiguration) {
  for (const [key, [min, max]] of Object.entries(configurationRanges)) {
    const value = input[key as keyof typeof configurationRanges];
    if (!Number.isFinite(value) || value < min || value > max)
      throw new Error(`Invalid tree setting: ${key}`);
  }
  if (!/^#[0-9a-f]{6}$/i.test(input.foliageColor))
    throw new Error("Use a six-digit foliage color.");
  return { ...input };
}
