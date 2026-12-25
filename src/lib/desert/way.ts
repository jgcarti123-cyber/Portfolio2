// The three places between the projects, as far as the rest of the page has to know them: where the stair and the water
// are, where the way leaves one and comes to the next, and how fast it is walked.
// (No imports, so the tests can load this file on its own. The shaders in places-shaders.ts use the same numbers.)

export type PlaceName = "dial" | "oasis" | "market";
/** Metres, more or less: right, up, and away from the reader. */
export type Spot = [x: number, y: number, z: number];
type Point = [x: number, y: number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** How far down on the places the reader looks. */
export const PITCH = 0.4;

/** The great stair of the sundial: its foot, the way it is turned, its slope, length and depth of a step. */
export const STAIR = { foot: [-16.5, 0, -1] as Spot, turn: 0.44, rise: 0.54, top: 25.2, run: 1.4 };

/** Below 0 in the water, above 0 on dry land. The same sum as pool() in places-shaders.ts. */
export function pool(x: number, z: number) {
  const a = Math.hypot((x + 3) / 23, (z + 1.6) / 8.2);
  const b = Math.hypot((x - 12.5) / 12.5, (z + 4.6) / 5.2);
  const edge = 0.5 * Math.sin(x * 0.29 + 1) + 0.36 * Math.sin(x * 0.71 + z * 0.5 + 2) + 0.18 * Math.sin(x * 1.6 - z * 0.7);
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

/** Where the dog waits at the oasis, and the stone the cat has taken. */
export const DOG = shore(-0.4);
export const CAT: Spot = [-9.4, 1.22, 8.9];

/** How a place lies on its sheet: px to a metre, and where its middle is. */
export type Lie = { px: number; x: number; y: number };

/** Where a spot is on the sheet. */
export const onSheet = ({ px, x, y }: Lie, [sx, sy, sz]: Spot): Point => [
  x + sx * px,
  y - (sy * Math.cos(PITCH) + sz * Math.sin(PITCH)) * px,
];

// ---- from one place to the next --------------------------------------------------------------------------

/** Where the way leaves a place, and where it comes to the next. */
export const EXITS: Record<PlaceName, Spot> = { dial: [35, 0, -5.4], oasis: [-31, 0, -3.4], market: [33, 0, -5.2] };
export const ENTRIES = { oasis: [30.5, 0, 4.6] as Spot, market: [-34, 0, -4.8] as Spot };

/** Px from one step to the next. */
export const STRIDE = 9;
/** An easy walk and the briskest one, in px a second, and how soon they get to it. */
export const EASY = 13;
export const BRISK = 27;
const HASTE = 32;

/** Walks on beside the reader for `dt` seconds, towards a point `left` px further on (or back, if negative). */
export function follow(speed: number, left: number, dt: number): number {
  const far = Math.abs(left);
  // Slow enough to be able to stop in time.
  const want = far < 2 ? 0 : Math.sign(left) * Math.min(BRISK, EASY + far * 0.12, Math.sqrt(2 * HASTE * far) * 0.9);
  const change = HASTE * dt * (Math.abs(want) < Math.abs(speed) ? 2 : 1);
  return speed + Math.max(-change, Math.min(change, want - speed));
}

/** Out to the margin at `x`, down it and in again, as a place for every step. */
export function trail(from: Point, to: Point, x: number, step: number): { at: Point; angle: number }[] {
  const side = Math.sign(x - from[0]) || 1;
  const bend = Math.min(70, Math.abs(to[1] - from[1]) / 3);
  const corners: Point[] = [from, [from[0] + (x - from[0]) * 0.75, from[1] + bend * 0.1], [x, from[1] + bend], [x + side * 2, (from[1] + to[1]) / 2], [x, to[1] - bend], [to[0] + (x - to[0]) * 0.75, to[1] - bend * 0.1], to];
  const fine: Point[] = [];
  for (let i = 0; i < corners.length - 1; i++) {
    const [a, b, c, d] = [corners[Math.max(0, i - 1)], corners[i], corners[i + 1], corners[Math.min(corners.length - 1, i + 2)]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      fine.push([0, 1].map((j) => b[j] + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j])))) as Point);
    }
  }
  fine.push(to);
  const steps: { at: Point; angle: number }[] = [];
  let left = step / 2;
  for (let i = 1; i < fine.length; i++) {
    const [a, b] = [fine[i - 1], fine[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left <= long; left += step) {
      const t = left / long;
      steps.push({ at: [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    }
    left -= long;
  }
  return steps;
}
