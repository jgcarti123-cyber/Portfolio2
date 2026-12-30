// The landscapes at the top of the page, how each is lit, and how the wind turns one into the next.
import { type Cut, type Dune, type Eye, type Field, lay, lift, MOST } from "./dunes";
import { clamp, lerp } from "./math";

const { PI } = Math;
type Direction = [number, number, number];
const unit = (...v: Direction) => v.map((a) => a / Math.hypot(...v)) as Direction;

export type Look = Cut & {
  /** Direction to the sun. */
  sun: Direction;
  /** 1 where the light doesn't come from the sun but from a lamp over the middle of the land, and how high that hangs. */
  lamp: number;
  high: number;
  /** How much of the light the bright sand throws back into the shade, and how pale the distance is. */
  glow: number;
  haze: number;
};
export type Land = { look: Look; dunes: Dune[] };
/** What the painter has to know: the dunes as they lie now, and how they are lit. */
export type Scape = { field: Field; look: Look };

/** A great dune with arms on every side: three winding crests that meet in one summit. */
const star = (x: number, z: number, tall: number, arm: number, wide: number, turn: number, start: number): Dune[] =>
  [1, 1.1, 1.05].map((k, i) => {
    const [bend, phase, a] = [14, start + i * 1.3, ((turn + i * 60) * PI) / 180];
    const off = bend * Math.sin(phase);
    return [
      ...([x - off * Math.cos(a), z - off * Math.sin(a), turn + i * 60, tall, arm * k, wide, wide] as const),
      ...([bend, 0.05, phase] as const),
    ];
  });

const kind = (look: Look, ...lands: Dune[][]): Land[] => lands.map((dunes) => ({ look, dunes }));

/** Light pours in through a valley, so the great dunes on both sides of it stand in blue. */
export const VALLEYS = kind(
  {
    ...{ taper: 0.8, roll: 0.08, hollow: 1.4, soft: 2.5, lean: 0.3, climb: 0.03 },
    ...{ sun: unit(0, 0.5, 0.5), lamp: 1, high: 80, glow: 0.95, haze: 0.2 },
  },
  [
    [-84, 205, 24, 32, 135, 74, 74, 24, 0.045, 0.6 + PI],
    [84, 205, -24, 32, 135, 74, 74, 24, 0.045, 0.6],
    ...star(0, 370, 46, 130, 66, 0, 1),
    [-250, 340, -10, 48, 130, 80, 80, 18, 0.045, 2],
    [250, 340, 10, 48, 130, 80, 80, 18, 0.045, 2],
  ],
  [
    [-104, 215, 8, 34, 135, 70, 70, 30, 0.05, 2.4 + PI],
    [104, 215, -8, 34, 135, 70, 70, 30, 0.05, 2.4],
    [0, 300, 90, 26, 150, 60, 60, 22, 0.04, PI / 2],
    [-230, 350, -14, 48, 130, 80, 80, 18, 0.045, 1],
    [230, 350, 14, 48, 130, 80, 80, 18, 0.045, 1 + PI],
  ],
  [
    ...star(-120, 225, 36, 125, 62, 10, 1),
    ...star(120, 225, 36, 125, 62, -130, 1 + PI),
    [0, 400, 90, 40, 200, 70, 70, 24, 0.035, PI / 2],
  ],
);

/** Winds from every side pile the sand up into peaks, with faces turned to the sun and away from it. */
export const PEAKS = kind(
  {
    ...{ taper: 0.95, roll: 0.06, hollow: 1.3, soft: 2.5, lean: 0, climb: 0.025 },
    ...{ sun: unit(-0.35, 0.5, 0.35), lamp: 0, high: 80, glow: 0.3, haze: 0.35 },
  },
  [
    ...star(-110, 290, 46, 130, 62, 14, 4.6),
    ...star(60, 220, 38, 128, 58, -22, 3.4),
    ...star(250, 370, 40, 120, 60, 0, 1),
  ],
  [
    ...star(-185, 330, 36, 120, 60, 20, 0.4),
    ...star(4, 230, 42, 132, 62, 0, 1.2),
    ...star(190, 340, 38, 120, 60, -10, 2),
  ],
  [
    ...star(-70, 225, 38, 128, 58, 26, 2.2),
    ...star(110, 280, 44, 130, 60, 30, 2.6),
    ...star(-250, 370, 40, 120, 60, 0, 1),
  ],
);

/** Wave behind wave, for as far as anyone can see. */
export const SEAS = kind(
  {
    ...{ taper: 0.7, roll: 0.2, hollow: 1.35, soft: 4, lean: 0, climb: 0.052 },
    ...{ sun: unit(-0.6, 0.42, 0.32), lamp: 0, high: 80, glow: 0.35, haze: 0.4 },
  },
  [
    [20, 138, 108, 13, 190, 38, 34, 18, 0.06, 2.6],
    [-30, 186, 72, 20, 230, 46, 40, 22, 0.05, 0.4],
    [20, 240, 104, 28, 280, 56, 50, 26, 0.043, 1.2],
    [-20, 305, 80, 38, 340, 66, 60, 30, 0.036, 3.1],
    [0, 390, 96, 48, 420, 80, 70, 34, 0.03, 0.2],
  ],
  [
    [0, 142, 88, 13, 190, 38, 34, 24, 0.055, 4.4],
    [10, 188, 92, 23, 230, 46, 40, 28, 0.046, 5.2],
    [0, 240, 88, 28, 280, 56, 50, 32, 0.04, 0.9],
    [0, 305, 93, 37, 340, 66, 60, 36, 0.033, 2.2],
    [0, 390, 88, 47, 420, 80, 70, 40, 0.028, 3.6],
  ],
  [
    [-10, 140, 70, 13, 190, 38, 34, 18, 0.06, 1.8],
    [30, 182, 106, 19, 230, 46, 40, 22, 0.05, 2],
    [-30, 235, 76, 28, 280, 56, 50, 26, 0.043, 3.4],
    [20, 300, 100, 37, 340, 66, 60, 30, 0.036, 0.4],
    [0, 385, 84, 48, 420, 80, 70, 34, 0.03, 1.7],
  ],
);

/** The end of the page: the long back of one dune, with the light behind it, that comes down to the last word. */
export const CLOSE: Land = {
  look: {
    ...{ taper: 1, roll: 0, hollow: 1.35, soft: 2.5, lean: 0.1, climb: 0.02 },
    ...{ sun: unit(0.5, 0.42, 0.42), lamp: 0, high: 80, glow: 0.8, haze: 0.25 },
  },
  dunes: [
    [-74, 172, 46, 34, 118, 66, 74, 9, 0.034, 0.4],
    [120, 330, 60, 26, 130, 80, 70, 14, 0.04, 2],
  ],
};

/** The low dunes over the other pages, a different kind for each. */
export const LOW = { shelf: SEAS[0], skills: PEAKS[1], blog: VALLEYS[1] };

/** The same land seen in a mirror, with the sun on the other side. */
export const mirrored = ({ look, dunes }: Land): Land => ({
  look: { ...look, sun: [-look.sun[0], look.sun[1], look.sun[2]] },
  dunes: dunes.map(([x, z, turn, tall, half, left, right, bend, pace, phase]) => [
    ...([-x, z, -turn, tall, half, right, left] as const),
    ...([-bend, pace, phase] as const),
  ]),
});

/**
 * The way the wind takes: always from a valley, and always back to one, with peaks and a sea of sand in between in
 * whichever order it likes, and never the same ones twice running. Gives the land after `k` winds.
 */
export function wander(random: () => number = Math.random) {
  const way: Land[] = [VALLEYS[0]];
  const last = new Map([[VALLEYS, 0]]);
  const next = (lands: Land[]) => {
    const others = lands.map((_, i) => i).filter((i) => i !== last.get(lands));
    const i = others[Math.floor(random() * others.length)];
    last.set(lands, i);
    return random() < 0.5 ? lands[i] : mirrored(lands[i]);
  };
  return (k: number) => {
    while (way.length <= k) way.push(...(random() < 0.5 ? [PEAKS, SEAS] : [SEAS, PEAKS]).map(next), next(VALLEYS));
    return way[k];
  };
}

/** How far the tallest crest in sight stays below the top edge of the drawing, in px. */
export const AIR = 14;

/**
 * A landscape made taller or lower, so that they all reach the same line whatever the screen. The light goes up and
 * down with it, so that it falls on the same places.
 */
export function fitted({ look, dunes }: Land, eye: Eye): Land {
  const by = lift(look, dunes, eye, AIR);
  const [x, y, z] = look.sun;
  return {
    look: { ...look, sun: unit(x, y * by, z), high: look.high * by },
    dunes: dunes.map((d) => d.map((v, i) => (i === 3 ? v * by : v)) as Dune),
  };
}

const ease = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
/** The wind crosses from the left, so the dunes there leave first. */
const LATE = 0.3;
/** How far a dune is carried while it sinks away, or while it rises. */
const CARRY = 60;
/** Dunes further apart than this, or turned further than this, don't become one another. */
const REACH = 215;
const TURN = 40;

/** Which dune of one land becomes which of the other: the nearest first. */
function pairs(from: Dune[], to: Dune[]) {
  const all = from.flatMap((a, i) => to.map((b, j) => ({ i, j, far: Math.hypot(a[0] - b[0], a[1] - b[1]), a, b })));
  const near = all.filter(({ far, a, b }) => far < REACH && Math.abs(a[2] - b[2]) < TURN);
  near.sort((p, q) => p.far - q.far);
  const [left, met] = [new Set<number>(), new Set<number>()];
  return near.filter(({ i, j }) => !left.has(i) && !met.has(j) && left.add(i) && met.add(j));
}

/** One land on its way to the next, 0 to 1. Dunes near each other travel; the rest sink away while others rise. */
export function between(from: Land, to: Land, t: number): Scape {
  if (t <= 0) return { field: lay(from.dunes), look: from.look };
  if (t >= 1) return { field: lay(to.dunes), look: to.look };
  const when = ([x, z]: Dune) => ease((t - clamp((x / z + 0.6) / 1.2) * LATE) / (1 - LATE));
  const met = pairs(from.dunes, to.dunes);
  const dunes: Dune[] = met.map(({ a, b }) => {
    const q = when(a);
    const d = a.map((v, k) => lerp(v, b[k], q)) as Dune;
    d[3] *= 1 - 0.22 * Math.sin(PI * q);
    return d;
  });
  const loose = (d: Dune, gone: number, way: number) =>
    dunes.push(d.map((v, i) => (i === 0 ? v + way * gone * CARRY : i === 3 ? v * (1 - gone) : v)) as Dune);
  from.dunes.forEach((d, i) => met.some((m) => m.i === i) || loose(d, when(d), 1));
  to.dunes.forEach((d, j) => met.some((m) => m.j === j) || loose(d, 1 - when(d), -1));
  const q = ease(t);
  const mix = (a: number, b: number) => lerp(a, b, q);
  const [a, b] = [from.look, to.look];
  return {
    field: lay(dunes.slice(0, MOST)),
    look: {
      taper: mix(a.taper, b.taper),
      roll: mix(a.roll, b.roll),
      hollow: mix(a.hollow, b.hollow),
      // Loose sand fills the corners while the dunes are on their way.
      soft: mix(a.soft, b.soft) + 9 * Math.sin(PI * q),
      lean: mix(a.lean, b.lean),
      climb: mix(a.climb, b.climb),
      sun: unit(mix(a.sun[0], b.sun[0]), mix(a.sun[1], b.sun[1]), mix(a.sun[2], b.sun[2])),
      lamp: mix(a.lamp, b.lamp),
      high: mix(a.high, b.high),
      glow: mix(a.glow, b.glow),
      haze: mix(a.haze, b.haze),
    },
  };
}
