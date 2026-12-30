// The shape of the dunes: how one is cut out of the sand, and how high it stands at any place.
// (No imports, so the tests can load this file on its own.)

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
const fract = (v: number) => v - Math.floor(v);

/**
 * One dune, seen from where the reader stands at 0, 0: x to the right and z away from them. Its crest runs away from
 * the reader (turned by `turn` degrees), and the sand falls off on both sides of it.
 */
export type Dune = [
  x: number,
  z: number,
  turn: number,
  height: number,
  /** Half the length of the crest. */
  half: number,
  /** How far each side reaches from the crest. */
  left: number,
  right: number,
  /** How far the crest swings from side to side, how often, and where it starts. */
  bend: number,
  pace: number,
  phase: number,
];

/** What the dunes of one landscape have in common. */
export type Cut = {
  /** How soon a crest falls away towards its ends. */
  taper: number;
  /** How much it rises and dips along the way. */
  roll: number;
  /** How hollow the sides are: 1 is a straight slope. */
  hollow: number;
  /** How softly dunes run into each other. */
  soft: number;
  /** Moves the summit towards the far end. */
  lean: number;
  /** How fast the land climbs in the distance, so that one dune is seen behind another. */
  climb: number;
};

/** The painter has room for this many dunes, as rows of SIZE numbers: two landscapes at once, while one becomes the other. */
export const MOST = 18;
export const SIZE = 12;
/** Dunes laid out for the painter: x, z, cos and sin of the turn, then the rest of a Dune from its height on. */
export type Field = Float32Array;

export function lay(dunes: Dune[]): Field {
  const field = new Float32Array(MOST * SIZE);
  dunes.forEach(([x, z, turn, ...rest], i) => {
    const a = (turn * Math.PI) / 180;
    field.set([x, z, Math.cos(a), Math.sin(a), ...rest], i * SIZE);
  });
  return field;
}

/** Places along the crest of a dune, between two parts of its half length: -1 is its near end, 1 its far one. */
export function crest([x, z, turn, , half, , , bend, pace, phase]: Dune, from: number, to: number, n = 9) {
  const a = (turn * Math.PI) / 180;
  return Array.from({ length: n }, (_, i): [x: number, z: number] => {
    const v = lerp(from, to, i / (n - 1)) * half;
    const u = bend * Math.sin(pace * v + phase);
    return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)];
  });
}

/** Where the land starts to climb. */
export const FOOT = 90;
const climb = (cut: Cut, z: number) => {
  const up = Math.max(0, z - FOOT);
  return ((up * up) / (up + 40)) * cut.climb;
};

export type Spot = [x: number, y: number, z: number];

/** The height of the dunes alone at a place. The same sum as dune() in shaders.ts. */
export function dunesAt(cut: Cut, f: Field, x: number, z: number) {
  let g = 0;
  for (let o = 0; o < f.length; o += SIZE) {
    const tall = f[o + 4];
    if (tall <= 0) continue;
    const [a, b] = [x - f[o], z - f[o + 1]];
    const v = b * f[o + 2] - a * f[o + 3];
    const q = v / f[o + 5];
    if (Math.abs(q) >= 1) continue;
    const [bend, pace, phase] = [f[o + 8], f[o + 9], f[o + 10]];
    const e = Math.pow(1 - q * q, cut.taper) * ease((1 - Math.abs(q)) / 0.4) * (1 + cut.lean * q);
    // Measured square to the crest, however it swings.
    const s = a * f[o + 2] + b * f[o + 3] - bend * Math.sin(pace * v + phase);
    const slope = bend * pace * Math.cos(pace * v + phase);
    const t = Math.abs(s) / Math.sqrt(1 + slope * slope) / ((s < 0 ? f[o + 6] : f[o + 7]) * (0.4 + 0.6 * e));
    if (t < 1)
      g = Math.max(g, tall * e * (1 + cut.roll * Math.sin(1.3 * pace * v + 2.3 * phase)) * Math.pow(1 - t, cut.hollow));
  }
  return g;
}

/** The height of the land at a place, without the ground's own unevenness. */
export const height = (cut: Cut, f: Field, x: number, z: number) => dunesAt(cut, f, x, z) + climb(cut, z);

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

/** How high the reader's eye is above the sand: low, so that the dunes tower. */
export const EYE = 10.5;

/** How tall dunes have to be made for the highest crest in sight to stand `air` px under the top of the sheet. */
export function lift(cut: Cut, dunes: Dune[], eye: Eye, air: number) {
  const field = lay(dunes);
  // The sides of the sheet crumble away.
  const side = (eye.W / 2 / eye.F) * 0.93;
  let by = Infinity;
  for (let z = FOOT; z < 480; z *= 1.012)
    for (let a = -side; a <= side; a += 0.012) {
      const g = dunesAt(cut, field, a * z, z);
      if (g > 1) by = Math.min(by, (eye.up + ((eye.horizon - air) * z) / eye.F - climb(cut, z)) / g);
    }
  return by;
}
