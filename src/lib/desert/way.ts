// The oasis, as far as those who live there have to know it: where the water is, and how a spot lies on the sheet.
// (No imports, so the tests can load this file on its own. The shader in oasis-shaders.ts uses the same numbers.)

/** Metres, more or less: right, up, and away from the reader. */
export type Spot = [x: number, y: number, z: number];
type Point = [x: number, y: number];

/** How far down on it the reader looks. */
export const PITCH = 0.4;

/** Below 0 in the water, above 0 on dry land. The same sum as pool() in oasis-shaders.ts. */
export function pool(x: number, z: number) {
  const a = Math.hypot((x + 3) / 23, (z + 1.6) / 8.2);
  const b = Math.hypot((x - 12.5) / 12.5, (z + 4.6) / 5.2);
  const edge =
    0.5 * Math.sin(x * 0.29 + 1) + 0.36 * Math.sin(x * 0.71 + z * 0.5 + 2) + 0.18 * Math.sin(x * 1.6 - z * 0.7);
  return Math.min(a - 1, (b - 1) * 0.8) * 6 + edge + Math.max(0, -21.5 - x) * 0.8;
}

/** How far away the water ends, going away from the reader. */
export function farShore(x: number) {
  let [wet, dry] = [-3, 14];
  if (pool(x, wet) > 0) return null;
  for (let i = 0; i < 24; i++) {
    const mid = (wet + dry) / 2;
    if (pool(x, mid) < 0) wet = mid;
    else dry = mid;
  }
  return (wet + dry) / 2;
}

/** Along the water's far side, a step from the edge even where the bank is shallow. */
function shore(x: number): Spot {
  let z = (farShore(x) ?? 0) + 1;
  while (pool(x, z) < 0.6) z += 0.05;
  return [x, 0, z];
}

/** Where the dog waits, and the stone the cat has taken. */
export const DOG = shore(-0.4);
export const CAT: Spot = [-9.4, 1.22, 8.9];

/** How it lies on its sheet: px to a metre, and where its middle is. */
export type Lie = { px: number; x: number; y: number };

/** Where a spot is on the sheet. */
export const onSheet = ({ px, x, y }: Lie, [sx, sy, sz]: Spot): Point => [
  x + sx * px,
  y - (sy * Math.cos(PITCH) + sz * Math.sin(PITCH)) * px,
];
