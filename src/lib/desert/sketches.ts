// The small drawings down the page: things in pencil, sand in pastel. Each draws into a sheet that already has the
// canvas's size and pixel ratio applied.
import type { Palette, Sky } from "./hours";
import { clamp, lerp, noise, rng } from "./math";
import type { Rgb, SandColours } from "./pastel";
import { grains, pen, ring, tooth, type Ctx } from "./pencil";
import { mix, rub, sandAt, step, tooth as paper } from "./rubbed";

/** The colours of the hour, and where its light comes from. */
export type Light = { pal: Palette; sky: Sky; sand: SandColours };
export type Sheet = Light & { c: Ctx; W: number; H: number };
type Point = [number, number];

/** Which way shadows fall, -1 to 1. */
const cast = (s: Sky) => -s.L[0];

/**
 * A minute glass: AIVA drafts a test case in about that long. `run` is how much sand is through, 0 to 1, and `turn`
 * is how far it has been tipped over on its way back to the start.
 */
export function hourglass({ c, W, H, pal, sky }: Sheet, run: number, turn = 0) {
  const R = rng(8);
  const S = H / 226;
  const cx = W / 2;
  const top = 14 * S;
  const bot = H - 22 * S;
  const mid = (top + bot) / 2;
  const hw = 45 * S;

  c.strokeStyle = pal.ink;
  for (let i = 0; i < 46; i++) {
    const q = R();
    const len = 14 + R() * 26;
    c.globalAlpha = (0.16 + R() * 0.3) * (1 - Math.sin(turn * Math.PI));
    c.lineWidth = 0.8;
    const x = cx + (R() - 0.5) * hw * 2 + (sky.day ? cast(sky) : 0) * q * 64 * S;
    const y = bot + 9 * S + q * 7;
    c.beginPath();
    c.moveTo(x - len / 2, y);
    c.lineTo(x + len / 2, y - 1);
    c.stroke();
  }

  c.save();
  c.translate(cx, mid);
  c.rotate(turn * Math.PI);
  c.translate(-cx, -mid);

  const half = (y: number) => {
    const t = Math.abs(y - mid) / (mid - top);
    const bulge = Math.pow(Math.sin(Math.min(1, t * 1.04) * Math.PI * 0.5), 1.55);
    return 2.4 + hw * bulge * (1 - 0.1 * Math.pow(t, 6));
  };
  const side = (s: number) =>
    Array.from({ length: 60 }, (_, i): Point => {
      const y = lerp(top + 8 * S, bot - 8 * S, i / 59);
      return [cx + s * half(y), y];
    });
  pen(c, side(-1), { width: 1.3, seed: 3 });
  pen(c, side(1), { width: 1.5, seed: 9 });
  for (const [y, q] of [
    [top, 0],
    [bot, 1],
  ]) {
    pen(c, ring(cx, y, hw + 13 * S, 6.5 * S), { seed: 4 + q, width: 1.3 });
    // Tipped over, the rims read the other way up; halfway they are only a line, so nothing jumps.
    pen(c, ring(cx, y + 6 * S, hw + 13 * S, 6.5 * S, 0.05, Math.PI - 0.05), { seed: 6 + q, width: 1.5 });
  }

  const level = lerp(top + 24 * S, mid - 2 * S, run);
  const hill = lerp(0, 58 * S, Math.pow(run, 0.6));
  const floor = bot - 9 * S;
  const upper = rng(31);
  grains(c, 2300, upper, pal.accent, 0.62, (a, b) => {
    const y = lerp(top + 24 * S, mid, Math.pow(a, 0.72));
    const x = (b * 2 - 1) * (half(y) - 2.5);
    // The surface dips in the middle as it drains.
    return y < level + 5 * S * (1 - Math.abs(x) / (26 * S)) ? null : [cx + x, y];
  });
  if (run > 0 && run < 1) {
    const stream = rng(Math.floor(run * 997));
    grains(c, 90, stream, pal.accent, 0.62, (a, b) => [cx + (a - 0.5) * 2, lerp(mid, floor - hill, b)]);
  }
  const lower = rng(57);
  grains(c, 3200, lower, pal.accent, 0.62, (a, b) => {
    const x = (a * 2 - 1) * hw * 0.97;
    const y = lerp(floor - 58 * S, floor, b);
    const surface = floor - hill * Math.exp(-(x * x) / (hw * hw * 0.42));
    return y < surface || Math.abs(x) > half(y) - 2 ? null : [cx + x, y];
  });
  c.restore();
  tooth(c, 0.4);
}

export type Peak = { x: number; y: number };

/**
 * The GitHub year: every week is a dune, as tall as the work in it, the small ones in front of the tall. Returns where
 * each week's crest is.
 */
export function year({ c, W, H, pal, sky, sand }: Sheet, weeks: number[], margin: number): Peak[] {
  const scale = c.getTransform().a;
  const base = H - 24;
  const max = Math.max(1, ...weeks);
  const gap = (W - margin * 2) / weeks.length;
  // Sand slides until it lies at the same slope, so a taller dune is a wider one.
  const peaks = weeks.map((v, i) => {
    const h = v ? 5 + Math.pow(v / max, 1.15) * (H - 58) : 0;
    return { x: margin + gap * (i + 0.55), h, l: gap * 2 + h * 1.9, r: gap * 0.8 + h * 1.25 };
  });
  const behind = peaks.filter((p) => p.h).sort((a, b) => b.h - a.h);
  const lightLeft = sky.L[0] < 0;

  // Every column of the drawing: the dunes that stand in it, the furthest first.
  const w = Math.round(W * scale);
  const columns = Array.from({ length: w }, (_, i) => {
    const x = i / scale;
    const over = behind.flatMap((p) => {
      const d = x - p.x;
      const t = d < 0 ? -d / p.l : d / p.r;
      if (t >= 1) return [];
      const h = p.h * (d < 0 ? Math.pow(Math.cos((t * Math.PI) / 2), 1.7) : Math.pow(1 - t, 1.12));
      return [{ top: base - h, tall: p.h, lit: d < 0 === lightLeft }];
    });
    return { over, side: Math.min(x, W - x) / 34 - 0.2, floor: base + (noise(x * 0.02, 3) - 0.5) * 3 };
  });
  const ground = mix(sand.peach, sand.coral, 0.45);

  const picture = rub(w, Math.round(H * scale), (px, py, g) => {
    const { over, side, floor } = columns[px];
    const y = py / scale;
    let colour: Rgb | null = null;
    let edge = 1;
    for (let i = over.length - 1; i >= 0; i--) {
      const { top, tall, lit } = over[i];
      if (y < top) continue;
      edge = clamp((y - top) * scale + 0.4 + g);
      const t = (y - top) / Math.max(22, tall * 0.8);
      // The night's shadows are kept lighter than the paper.
      colour = sandAt(sand, lit, lit ? t : t + (pal.chalk ? 0.5 : 0.1), g);
      break;
    }
    if (y > floor || !colour) {
      if (y < floor - 0.6) return null;
      colour = mix(ground, sand.violet, clamp(g * 0.5 + 0.1));
    } else if (y > floor - 10) colour = mix(colour, ground, step(floor - 10 + g * 6, floor, y));
    // It crumbles away at the foot and at both ends.
    const foot = (floor + 17 - y) / 17 + (noise(px * 0.012, py * 0.05) - 0.5) * 0.7;
    return [colour, edge * step(0.02, 0.62, Math.min(foot, side) + g * 0.8) * paper(px, py, g)];
  });
  c.drawImage(picture, 0, 0, W, H);
  return peaks.map(({ x, h }) => ({ x, y: base - h }));
}

/** The light-pull: a cord and a bulb that glows at night. `pull` is how far down it is held. */
export function cord({ c, W, pal }: Sheet, length: number, pull: number) {
  const x = W / 2;
  const y = length + pull;
  c.strokeStyle = pal.ink;
  pen(c, [[x, -4], [x + 0.6, y]], { width: 1.2, seed: 4, wobble: 0.5 });
  const bulb: Point[] = [
    [x - 2.6, y],
    [x - 3, y + 5],
    [x - 7.4, y + 13],
    [x - 6, y + 21],
    [x, y + 24.5],
    [x + 6, y + 21],
    [x + 7.4, y + 13],
    [x + 3, y + 5],
    [x + 2.6, y],
    [x - 2.6, y],
  ];
  if (pal.chalk) {
    c.fillStyle = pal.accent;
    c.globalAlpha = 0.9;
    c.beginPath();
    bulb.forEach((b) => c.lineTo(...b));
    c.fill();
  }
  pen(c, bulb, { width: 1.2, seed: 9, wobble: 0.5 });
}

/** A pencil underline for links. */
export function underline({ c, W, pal }: Sheet) {
  const seed = W * 0.37;
  c.strokeStyle = pal.ink;
  pen(c, [[1, 3], [W * 0.5, 2.4], [W - 2, 3.2]], { width: 1.1, seed, wobble: 0.7 });
  pen(c, [[W * 0.16, 5.6], [W * 0.92, 5.2]], { width: 0.8, seed: seed + 4, alpha: 0.6, wobble: 0.6, twice: false });
}
