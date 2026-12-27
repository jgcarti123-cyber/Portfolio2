// The small drawings down the page: things in pencil, sand in pastel. Each draws into a sheet that already has the
// canvas's size and pixel ratio applied.
import type { Light, Rgb } from "./light";
import { clamp, noise } from "./math";
import { pen, type Ctx } from "./pencil";
import { mix, rub, sandAt, step, tooth as paper } from "./rubbed";

export type Sheet = Light & { c: Ctx; W: number; H: number };

export type Peak = { x: number; y: number };

/**
 * The GitHub year: every week is a dune, as tall as the work in it, the small ones in front of the tall. Returns where
 * each week's crest is.
 */
export function year({ c, W, H, sun, sand }: Sheet, weeks: number[], margin: number): Peak[] {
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
  const lightLeft = sun[0] < 0;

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
      colour = sandAt(sand, lit, lit ? t : t + 0.1, g);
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

/** A pencil underline for links. */
export function underline({ c, W, ink }: Sheet) {
  const seed = W * 0.37;
  c.strokeStyle = ink;
  pen(c, [[1, 3], [W * 0.5, 2.4], [W - 2, 3.2]], { width: 1.1, seed, wobble: 0.7 });
  pen(c, [[W * 0.16, 5.6], [W * 0.92, 5.2]], { width: 0.8, seed: seed + 4, alpha: 0.6, wobble: 0.6, twice: false });
}
