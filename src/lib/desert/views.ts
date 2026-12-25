// How each drawing on the home page looks at the desert: from where, and with which words standing in it.
import { HILLS, LANDS, lay } from "./dunes";
import type { View } from "./sand";
import type { WordSpec } from "./words";

/** Below this the drawings take their phone layout. Matches the media query in desert.css. */
export const PHONE = 720;

type Seen = Pick<View, "eye" | "edge">;

/** The top of the page. */
export function heroView(W: number, H: number): Seen & { words: WordSpec[]; arc: Arc } {
  const phone = W < PHONE;
  const k = phone ? W / 390 : Math.min(1, W / 800);
  const horizon = phone ? 142 : 156;
  // Left edges, sizes and distances; the further words stand higher up the sheet.
  const [home, shelf, skills, blog] = (
    phone
      ? [[14, 58, 56], [180, 29, 63], [256, 25, 68], [326, 21, 73]]
      : [[47, 88, 56], [422, 45, 64], [533, 38, 70], [628, 32, 76]]
  ).map(([sx, px, z]) => ({ sx: sx * k, px: px * Math.min(1.3, k), z }));
  const margin = phone ? 24 : 52;
  return {
    eye: { W, H, F: phone ? Math.min(740, 300 + W * 0.56) : 740 * k, horizon, up: 14 },
    edge: phone ? 0 : 140,
    words: [
      { text: "Home.", ...home, sink: phone ? 0.02 : 0.06, tone: 1 },
      { text: "Shelf", ...shelf, sink: 0.04, tone: 0.86 },
      { text: "Skills", ...skills, sink: 0.04, tone: 0.82 },
      { text: "Blog", ...blog, sink: -0.2, tone: 0.78 },
    ],
    // The sun and its label stay clear of the name at the top.
    arc: { x0: margin, x1: W - margin, base: horizon - 6, rise: horizon - (phone ? 48 : 41) },
  };
}

/** One of the climbs between the projects. */
export function climbView(i: number, W: number, H: number): Seen & Pick<View, "field" | "bare"> {
  const phone = W < PHONE;
  const F = phone ? Math.min(740, 260 + W * 0.45) : 740;
  return {
    field: lay(HILLS[i].dunes),
    eye: { W, H, F, horizon: H * (phone ? 0.64 : 0.622), up: 11 },
    edge: phone ? 60 : 140,
    bare: true,
  };
}

/** The foot of the page. */
export function closeView(W: number, H: number): Seen & Pick<View, "field" | "bare"> & { words: WordSpec[] } {
  const phone = W < PHONE;
  const word = phone ? { sx: W - 176, px: 58 } : { sx: W - 322, px: 78 };
  return {
    field: lay(LANDS[4]),
    eye: { W, H, F: phone ? Math.min(740, 300 + W * 0.56) : 740, horizon: 128, up: 14 },
    edge: phone ? 0 : 140,
    bare: true,
    words: [{ text: "Hello.", ...word, z: phone ? 52 : 60, sink: 0.05, tone: 0.95 }],
  };
}

/** The path the sun and the moons take: steep at both ends, so a low sun is still seen beside the dunes. */
export type Arc = { x0: number; x1: number; base: number; rise: number };

export const onArc = (a: Arc, d: number): [number, number] => [
  a.x0 + (a.x1 - a.x0) * d,
  a.base - Math.sign(Math.sin(Math.PI * d)) * Math.pow(Math.abs(Math.sin(Math.PI * d)), 0.62) * a.rise,
];

