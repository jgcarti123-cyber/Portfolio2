// The colours of the sand through the day: warm on the side the sun is on, blue and violet on the other.
// (No imports, so the tests can load this file on its own.)

export type Rgb = [number, number, number];

const NAMES = ["hazeTop", "haze", "cream", "peach", "coral", "deep", "violet", "rose", "ink", "grain"] as const;
/** Each colour as red, green and blue from 0 to 1. */
export type SandColours = Record<(typeof NAMES)[number], Rgb>;

/** Dawn, morning, late afternoon and dusk. Colours between two rows are mixed. */
const DAY: [number, ...string[]][] = [
  [6.2, "#c9b7cc", "#efcdbd", "#f8e6d2", "#eeb49a", "#cf8a9b", "#4b4a7c", "#8d7fae", "#b98aa6", "#33304a", "#e6a48c"],
  [9.5, "#b9d3cf", "#f3dcc2", "#fbead0", "#f2ad7a", "#dd7a6a", "#2f4f7a", "#7f86b4", "#c08aa0", "#2b3145", "#e08a5c"],
  [15.5, "#c3cbbb", "#f6d6a8", "#fce3b4", "#f09a55", "#d65f49", "#3a3f78", "#8a6b9e", "#c2738a", "#2a2a42", "#db7438"],
  [17.9, "#b06a86", "#f7a968", "#ffd08a", "#ee7440", "#b93a45", "#2c2558", "#6d3f7e", "#a04368", "#191530", "#ffcf96"],
];
const NIGHT = ["#1b3350", "#3b6a80", "#f3dfc0", "#b0747c", "#6c6a9a", "#0f1c3a", "#27406b", "#4a5a8c", "#efe6d2", "#f2d5b0"];

/** The sand turns when the paper does (halfway between the light and dark rows in hours.ts). */
const DAWN = 5.75;
const DUSK = 18.525;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
const named = (of: (i: number) => Rgb) => Object.fromEntries(NAMES.map((name, i) => [name, of(i)])) as SandColours;

export function sandColours(hour: number): SandColours {
  if (hour < DAWN || hour >= DUSK) return named((i) => rgb(NIGHT[i]));
  const h = Math.max(DAY[0][0], Math.min(DAY[DAY.length - 1][0], hour));
  let k = 0;
  while (k < DAY.length - 2 && DAY[k + 1][0] <= h) k++;
  const [a, b] = [DAY[k], DAY[k + 1]];
  const f = (h - a[0]) / (b[0] - a[0]);
  return named((i) => {
    const to = rgb(b[i + 1] as string);
    return rgb(a[i + 1] as string).map((v, j) => v + (to[j] - v) * f) as Rgb;
  });
}

/** Hours when the sand is dark enough for faint words to be lost on it. */
export const isDim = (hour: number) => hour < 7.5 || hour > 16.5;

export const css = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`;
