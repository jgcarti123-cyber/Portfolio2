// The one light everything on the page is drawn in: white paper, navy ink, and a morning sun low on the left that turns
// the sand apricot and its shade cobalt. The first three colours are repeated in desert.css.
// (No imports, so the tests can load this file on its own.)

/** Red, green and blue from 0 to 1. */
export type Rgb = [number, number, number];
type Direction = [number, number, number];

export const PAPER = "#ffffff";
export const INK = "#101935";
export const EMBER = "#ff5a3c";

const SAND = {
  hazeTop: "#dfe9ff",
  haze: "#fff0df",
  // The lit side, from where it is brightest.
  cream: "#fff1cf",
  peach: "#ffd3a3",
  coral: "#ffa97c",
  // The shade, from where it is darkest.
  deep: "#2344dd",
  violet: "#7ea2ff",
  /** Where light and shade meet. */
  rose: "#ffc3a6",
  ink: INK,
  /** What the wind blows off the crests. */
  grain: "#ffc994",
};
export type SandColours = Record<keyof typeof SAND, Rgb>;

export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;

const unit = (...v: Direction) => v.map((a) => a / Math.hypot(...v)) as Direction;

export type Light = {
  ink: string;
  accent: string;
  sand: SandColours;
  /** Direction to the sun. */
  sun: Direction;
  /** A lower, raking light, used only for the shadows the words throw. */
  low: Direction;
};

export const LIGHT: Light = {
  ink: INK,
  accent: EMBER,
  sand: Object.fromEntries(Object.entries(SAND).map(([name, colour]) => [name, hex(colour)])) as SandColours,
  sun: unit(-0.732, 0.656, -0.184),
  low: unit(-0.2, 0.663, 0.721),
};

export const css = ([r, g, b]: Rgb, alpha = 1) =>
  `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`;
