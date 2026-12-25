// The dunes: where they lie, and how the wind turns one landscape into the next.
// (No imports, so the tests can load this file on its own.)

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
const fract = (v: number) => v - Math.floor(v);

/**
 * One dune, seen from where the reader stands at 0, 0: x to the right and z away from them. The wind blows towards
 * +x (turned by `turn` degrees); the long side faces it and the steep side falls away behind the crest.
 */
export type Dune = [
  x: number, z: number, turn: number, height: number,
  /** Half the length of the crest. */
  half: number,
  /** How far each side reaches from the crest. */
  windward: number, lee: number,
  /** How far the crest swings from side to side, how often, and where it starts. */
  bend: number, pace: number, phase: number,
  /** Pulls both ends downwind, into a crescent. */
  horns: number,
];

/** The painter always has room for this many dunes, as rows of SIZE numbers. */
export const MOST = 9;
export const SIZE = 12;
/** Dunes laid out for the painter: x, z, cos and sin of the turn, then the rest of a Dune from its height on. */
export type Field = Float32Array;

export const LANDS: Dune[][] = [
  // A sword dune: one tall crest winding away, with a lit side and a dark side.
  [
    [20, 196, 9, 37, 112, 78, 47, 17, 0.043, 2.5, 0],
    [-92, 262, -8, 25, 96, 66, 36, 12, 0.045, 0.6, 0.0008],
    [120, 268, 14, 26, 104, 64, 38, 14, 0.042, 2.2, 0],
    [-62, 140, 2, 6.5, 38, 26, 11, 4, 0.1, 1.2, 0.004],
    [78, 128, 6, 5.5, 34, 24, 10, 3.4, 0.11, 0.3, 0.005],
    [30, 390, 4, 36, 150, 110, 52, 14, 0.03, 0.9, 0],
    [-190, 380, -4, 33, 150, 104, 50, 14, 0.03, 1.8, 0],
    [214, 400, 8, 36, 160, 108, 52, 14, 0.03, 2.8, 0],
  ],
  // A field of small crescents, all heading the same way.
  [
    [-34, 170, -6, 21, 58, 54, 27, 2, 0.03, 0.4, 0.0058],
    [52, 206, -4, 23, 62, 56, 29, 2, 0.03, 2.1, 0.0056],
    [128, 262, -6, 25, 72, 62, 32, 2, 0.03, 0.4, 0.006],
    [-88, 232, -6, 22, 64, 58, 28, 2, 0.03, 0.2, 0.007],
    [40, 126, -8, 8, 28, 24, 11, 1, 0.03, 2.6, 0.017],
    [10, 304, -4, 27, 80, 68, 34, 2, 0.03, 2.8, 0.005],
    [-150, 330, -4, 28, 86, 70, 36, 2, 0.03, 0.6, 0.005],
    [196, 352, -4, 29, 88, 72, 36, 2, 0.03, 1.8, 0.005],
    [92, 404, -4, 33, 110, 84, 42, 2, 0.03, 0.9, 0.004],
  ],
  // A star dune: winds from every side pile it up in the middle and pull out its arms.
  [
    [4, 214, -30, 45, 126, 50, 46, 9, 0.045, 0.6, 0],
    [0, 212, 40, 45, 126, 50, 46, 9, 0.045, 2.6, 0],
    [10, 216, 86, 42, 118, 48, 46, 8, 0.05, 1.2, 0],
    [-104, 168, 4, 9, 46, 32, 15, 5, 0.09, 1.2, 0.003],
    [100, 142, -6, 7, 40, 28, 12, 4, 0.1, 0.3, 0.005],
    [150, 350, 6, 32, 140, 92, 46, 14, 0.035, 0.9, 0],
    [-170, 350, -6, 34, 150, 96, 48, 14, 0.033, 1.8, 0],
    [250, 400, 4, 34, 160, 100, 50, 14, 0.03, 2.8, 0],
    [10, 420, 0, 38, 170, 110, 54, 14, 0.03, 1, 0],
  ],
  // Linear dunes, side by side for as far as anyone can see.
  [
    [-6, 262, 4, 23, 170, 34, 21, 9, 0.05, 1.6, 0],
    [60, 266, 14, 24, 174, 35, 22, 9, 0.05, 1.1, 0],
    [134, 272, 24, 25, 178, 36, 23, 9, 0.05, 0.6, 0],
    [-72, 266, -8, 24, 172, 35, 22, 9, 0.05, 2.1, 0],
    [-146, 272, -19, 25, 176, 36, 23, 9, 0.05, 2.6, 0],
    [24, 420, 2, 33, 130, 80, 44, 8, 0.04, 2.8, 0],
    [-130, 420, -4, 34, 130, 80, 44, 8, 0.04, 0.6, 0],
    [176, 420, 6, 34, 130, 80, 44, 8, 0.04, 1.8, 0],
    [280, 420, 6, 30, 130, 80, 44, 8, 0.04, 0.9, 0],
  ],
  // One great crescent, its horns pointing downwind around a hollow.
  [
    [-16, 184, -12, 35, 92, 86, 42, 5, 0.03, 0.8, 0.0062],
    [122, 250, -8, 22, 70, 58, 28, 4, 0.04, 2.1, 0.006],
    [150, 320, -6, 27, 96, 74, 36, 8, 0.04, 0.4, 0.002],
    [64, 128, -10, 7, 26, 22, 10, 1, 0.05, 0.2, 0.018],
    [-104, 136, -8, 6, 26, 22, 9, 1, 0.05, 2.6, 0.018],
    [-130, 330, -4, 29, 110, 82, 40, 10, 0.036, 2.8, 0.001],
    [40, 390, -2, 34, 140, 100, 48, 12, 0.03, 0.6, 0],
    [-230, 390, -2, 34, 140, 100, 48, 12, 0.03, 1.8, 0],
    [240, 400, 2, 36, 150, 104, 50, 12, 0.03, 0.9, 0],
  ],
];

/** The dunes someone walks over between the projects: two crests each. The middle pair is crossed right to left. */
export const HILLS: { dunes: Dune[]; back: boolean }[] = [
  {
    back: false,
    dunes: [
      [34, 200, 4, 31, 118, 62, 44, 12, 0.045, 2.4, 0],
      [-58, 178, 6, 15, 74, 36, 22, 6, 0.06, 0.8, 0],
      [120, 330, 0, 20, 120, 80, 46, 10, 0.03, 1, 0],
    ],
  },
  {
    back: true,
    dunes: [
      [-32, 200, 176, 32, 118, 64, 44, 12, 0.045, 0.7, 0],
      [60, 178, 174, 16, 74, 38, 23, 6, 0.06, 2.6, 0],
      [-130, 330, 180, 20, 120, 80, 46, 10, 0.03, 1, 0],
    ],
  },
  {
    back: false,
    dunes: [
      [-26, 196, 4, 28, 112, 54, 38, 11, 0.045, 2.2, 0],
      [54, 186, 2, 20, 86, 44, 30, 7, 0.055, 0.6, 0],
      [150, 330, 0, 20, 120, 80, 46, 10, 0.03, 1, 0],
    ],
  },
];

const FLAT: Dune = [0, 200, 0, 0, 50, 50, 50, 0, 0, 0, 0];

function put(field: Field, i: number, [x, z, turn, ...rest]: number[]) {
  const a = (turn * Math.PI) / 180;
  field.set([x, z, Math.cos(a), Math.sin(a), ...rest], i * SIZE);
}

export function lay(dunes: Dune[]): Field {
  const field = new Float32Array(MOST * SIZE);
  for (let i = 0; i < MOST; i++) put(field, i, dunes[i] ?? FLAT);
  return field;
}

/** How far a dune is carried while it sinks away, or while it rises. */
const CARRY = 74;
/** The wind crosses from the left, so the dunes there leave first. */
const LATE = 0.32;

/**
 * The dunes after `t` landscapes' worth of wind: 1.4 is two fifths of the way from the second to the third. Dunes only
 * ever travel downwind: one that would have to go back sinks into the sand, and another rises in its place.
 */
export function fieldAt(t: number): Field {
  const n = LANDS.length;
  const k = Math.floor(t);
  const [from, to] = [LANDS[k % n], LANDS[(k + 1) % n]];
  const field = new Float32Array(MOST * SIZE);
  for (let i = 0; i < MOST; i++) {
    const a = from[i] ?? FLAT;
    const b = to[i] ?? FLAT;
    const late = clamp((a[0] / a[1] + 0.6) / 1.2) * LATE;
    const q = ease((t - k - late) / (1 - LATE));
    let d: number[];
    if (b[0] >= a[0] && Math.abs(b[1] - a[1]) < 60) {
      d = a.map((v, j) => lerp(v, b[j], q));
      d[3] *= 1 - 0.3 * Math.sin(Math.PI * q);
    } else if (q < 0.5) {
      d = [...a];
      d[0] += q * CARRY;
      d[3] *= ease(1 - q * 2);
    } else {
      d = [...b];
      d[0] -= (1 - q) * CARRY;
      d[3] *= ease(q * 2 - 1);
    }
    put(field, i, d);
  }
  return field;
}

/** How a crest falls towards its two ends, by how far along it is (-1 to 1). */
const taper = (q: number) => Math.pow(Math.max(0, 1 - q * q), 1.75);
const swing = (f: Field, o: number, v: number) => f[o + 8] * Math.sin(f[o + 9] * v + f[o + 10]) + f[o + 11] * v * v;

export type Spot = [x: number, y: number, z: number];

/** A point on the crest of dune i, v along from its middle. */
export function crest(f: Field, i: number, v: number): Spot {
  const o = i * SIZE;
  const s = swing(f, o, v);
  return [f[o] + s * f[o + 2] - v * f[o + 3], f[o + 4] * taper(v / f[o + 5]), f[o + 1] + s * f[o + 3] + v * f[o + 2]];
}

/** The height of the dunes at a place, without the ground's own unevenness. The same sum as dune() in shaders.ts. */
export function height(f: Field, x: number, z: number) {
  let g = 0;
  for (let o = 0; o < f.length; o += SIZE) {
    const tall = f[o + 4];
    if (tall <= 0) continue;
    const [a, b] = [x - f[o], z - f[o + 1]];
    const v = b * f[o + 2] - a * f[o + 3];
    const q = v / f[o + 5];
    if (q <= -1 || q >= 1) continue;
    const e = taper(q);
    const s = a * f[o + 2] + b * f[o + 3] - swing(f, o, v);
    if (s >= 0) g = Math.max(g, tall * (e - s / f[o + 7]));
    else {
      const t = -s / (f[o + 6] * (0.55 + 0.45 * e));
      if (t < 1) g = Math.max(g, tall * e * Math.pow(0.5 + 0.5 * Math.cos(Math.PI * t), 1.12));
    }
  }
  return g;
}

function hash(a: number, b: number) {
  let x = fract(a * 123.34);
  let y = fract(b * 456.21);
  const d = x * (x + 45.32) + y * (y + 45.32);
  x += d;
  y += d;
  return fract(x * y);
}

function noise(a: number, b: number) {
  const [i, j] = [Math.floor(a), Math.floor(b)];
  const [f, g] = [ease(a - i), ease(b - j)];
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g);
}

/** The ground's own low swells, which drift with the wind. The same sum as base() in shaders.ts. */
export function base(x: number, z: number, drift: number) {
  const a = x * 0.045 - drift + 5;
  const b = z * 0.05 + 5;
  const sum = noise(a, b) * 0.55 + noise(a * 2.1 + 7, b * 2.1 + 7) * 0.3 + noise(a * 4.3 + 1, b * 4.3 + 1) * 0.15;
  return (sum - 0.5) * 1.1;
}

/** Where the reader stands and how the desert falls onto the sheet. */
export type Eye = {
  W: number;
  H: number;
  /** Focal length, in px. */
  F: number;
  /** Where on the sheet the ground meets the sky. */
  horizon: number;
  /** Height of the eye above the sand. */
  up: number;
};

export const project = (e: Eye, [x, y, z]: Spot): [number, number] => [
  e.W / 2 + (e.F * x) / z,
  e.horizon + (e.F * (e.up - y)) / z,
];

/** Whether nothing stands between the eye and a spot. */
export function inSight(f: Field, e: Eye, [x, y, z]: Spot) {
  for (let q = 0.4; q < 0.985; q += 0.02) if (height(f, x * q, z * q) > lerp(e.up, y + 0.8, q)) return false;
  return true;
}

/** The outline of the land against the sky, every 4px across the sheet. */
export function skyline(f: Field, e: Eye, drift = 0): [number, number][] {
  const out: [number, number][] = [];
  for (let sx = 0; sx <= e.W; sx += 4) {
    let top = Infinity;
    for (let z = 60; z < 430; z *= 1.02) {
      const x = ((sx - e.W / 2) * z) / e.F;
      top = Math.min(top, project(e, [x, height(f, x, z) + base(x, z, drift), z])[1]);
    }
    out.push([sx, top]);
  }
  return out;
}
