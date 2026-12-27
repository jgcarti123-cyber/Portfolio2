// Pastel by hand, a pixel at a time, for the small drawings: the same colours and grain as the big dunes.
import { clamp, lerp, noise } from "./math";
import type { Rgb, SandColours } from "./light";

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(a: number, b: number) {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/** The tooth of the paper at a pixel, -0.5 to 0.5: fine grains with some coarser ones among them. */
export const grit = (x: number, y: number) =>
  hash(Math.floor(x * 0.62), Math.floor(y * 0.62)) * 0.6 +
  hash(Math.floor(x * 0.36) + 3, Math.floor(y * 0.36)) * 0.4 -
  0.5;

/** Sand on the side the light falls on (`lit`) or in the shade, `t` of the way down from the crest. */
export function sandAt(s: SandColours, lit: boolean, t: number, g: number): Rgb {
  const c = lit
    ? mix(mix(s.cream, s.peach, step(0, 0.32, t + g * 0.2)), s.coral, step(0.3, 0.95, t + g * 0.24))
    : mix(s.deep, s.violet, step(0, 0.9, t + g * 0.3));
  return [c[0] + g * 0.07, c[1] + g * 0.07, c[2] + g * 0.07];
}

/** Fills a canvas pixel by pixel. `at` gives a colour and how much of it there is, or null for bare paper. */
export function rub(w: number, h: number, at: (x: number, y: number, g: number) => [Rgb, number] | null) {
  const cv = document.createElement("canvas");
  [cv.width, cv.height] = [w, h];
  const c = cv.getContext("2d")!;
  const img = c.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const g = grit(x, y);
      const p = at(x, y, g);
      if (!p) continue;
      const [[r, gr, b], a] = p;
      img.data[i] = r * 255;
      img.data[i + 1] = gr * 255;
      img.data[i + 2] = b * 255;
      img.data[i + 3] = clamp(a) * 255;
    }
  c.putImageData(img, 0, 0);
  return cv;
}

/** Where the paper shows through: a little everywhere, more in patches. */
export const tooth = (x: number, y: number, g: number) =>
  lerp(0.74, 1, step(0, 0.3, noise(x * 0.5, y * 0.5) * 0.6 + (g + 0.5) * 0.4));
export { mix, step };
