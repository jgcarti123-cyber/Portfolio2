// The pencil: lines that press harder in places, scribbled fills, grains, and the tooth of the paper.
import { clamp, lerp, noise, rng, TAU } from "./math";

export type Ctx = CanvasRenderingContext2D;
type Point = [number, number];

/** Letters sit a little tighter than the font's own spacing, in em. */
const TRACKING = -0.04;
const wordFont = (px: number, family: string) => `600 ${px}px ${family}`;

export function wordWidth(c: Ctx, text: string, px: number, family: string) {
  c.font = wordFont(px, family);
  return c.measureText(text).width + text.length * TRACKING * px;
}

/** Sets a word letter by letter (keeping its kerning), since Safari has no letter-spacing on canvas. */
export function fillWord(c: Ctx, text: string, x: number, y: number, px: number, family: string) {
  c.font = wordFont(px, family);
  for (let i = 0; i < text.length; i++) {
    const before = c.measureText(text.slice(0, i + 1)).width - c.measureText(text[i]).width;
    c.fillText(text[i], x + before + i * TRACKING * px, y);
  }
}

let grain: HTMLCanvasElement | null = null;

/** Rubs the paper's tooth out of whatever has been drawn so far. */
export function tooth(c: Ctx, amount: number) {
  if (!grain) {
    const n = 320;
    grain = document.createElement("canvas");
    grain.width = grain.height = n;
    const g = grain.getContext("2d")!;
    const im = g.createImageData(n, n);
    const r = rng(3);
    const a = Float32Array.from({ length: n * n }, () => r());
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const right = (x + 1) % n;
        const down = ((y + 1) % n) * n;
        const v = a[y * n + x] * 0.55 + (a[y * n + right] + a[down + x] + a[down + right]) * 0.15;
        im.data[(y * n + x) * 4 + 3] = clamp((v - 0.5) * 5.2) * 255;
      }
    }
    g.putImageData(im, 0, 0);
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "destination-out";
  c.globalAlpha = amount;
  c.fillStyle = c.createPattern(grain, "repeat")!;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}

/** Faint speckle for the whole page, as a data URL. */
export function paperGrain() {
  const n = 220;
  const cv = document.createElement("canvas");
  cv.width = cv.height = n;
  const g = cv.getContext("2d")!;
  const im = g.createImageData(n, n);
  const r = rng(77);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = r();
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v > 0.5 ? 255 : 0;
    im.data[i + 3] = Math.abs(v - 0.5) * 26;
  }
  g.putImageData(im, 0, 0);
  return cv.toDataURL();
}

export type Stroke = {
  width?: number;
  alpha?: number;
  seed?: number;
  /** How unsteady the hand is, in px. */
  wobble?: number;
  /** Go over the line a second time in places. */
  twice?: boolean;
};

export function pen(c: Ctx, points: Point[], stroke: Stroke = {}) {
  const { width = 1.3, alpha = 0.9, seed = 1, wobble = 0.9, twice = true } = stroke;
  const out: Point[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4));
    for (let k = 1; k <= n; k++) out.push([lerp(x0, x1, k / n), lerp(y0, y1, k / n)]);
  }
  for (let pass = 0; pass < (twice ? 2 : 1); pass++) {
    for (let i = 0; i < out.length - 1; i += 2) {
      const press = noise(i * 0.09 + seed, pass * 7 + seed);
      if (pass && press < 0.45) continue;
      c.globalAlpha = Math.min(1, alpha * (0.45 + 0.6 * press));
      c.lineWidth = width * (0.55 + 0.8 * press);
      c.beginPath();
      for (let k = i; k <= Math.min(out.length - 1, i + 3); k++) {
        const x = out[k][0] + (noise(k * 0.16 + seed, 1 + pass) - 0.5) * 2 * wobble;
        const y = out[k][1] + (noise(k * 0.16 + seed, 5 + pass) - 0.5) * 2 * wobble;
        if (k === i) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    }
  }
}

/** Points around an ellipse; by default the hand runs a little past where it started. */
export const ring = (cx: number, cy: number, rx: number, ry: number, from = 0, to = TAU + 0.35, n = 40): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(from, to, i / n);
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
  });

/** Loose dots. `at` turns two random numbers into a place, or null to leave that one out. */
export function grains(
  c: Ctx,
  n: number,
  R: () => number,
  colour: string,
  size: number,
  at: (a: number, b: number) => Point | null,
) {
  c.fillStyle = colour;
  for (let i = 0; i < n; i++) {
    // Always four numbers per grain, so one falling away never moves the rest.
    const p = at(R(), R());
    const alpha = 0.45 + R() * 0.5;
    const r = size * (0.6 + R() * 0.7);
    if (!p) continue;
    c.globalAlpha = alpha;
    c.beginPath();
    c.arc(p[0], p[1], r, 0, TAU);
    c.fill();
  }
}

/** A disc coloured in with one back-and-forth line. */
export function scribble(c: Ctx, cx: number, cy: number, r: number, colour: string, seed: number, gap = 2.1) {
  const R = rng(seed * 31 + 7);
  const angle = -0.9 + R() * 0.3;
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, TAU);
  c.clip();
  c.strokeStyle = c.fillStyle = colour;
  c.translate(cx, cy);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(-r, -r - 1);
  for (let y = -r - 1, side = 1; y < r + 2; side = -side) {
    const h = Math.sqrt(Math.max(0, r * r - y * y)) + 1;
    c.lineTo(side * h + (R() - 0.5) * 2, y + (R() - 0.5));
    y += gap * (0.75 + R() * 0.5);
  }
  c.globalAlpha = 0.9;
  c.lineWidth = 1.5;
  c.stroke();
  c.globalAlpha = 0.28;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}
