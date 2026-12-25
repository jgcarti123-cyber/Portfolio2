// What hangs over the dunes: the path of the hours, the sun by day, and stars and two moons by night.
import { palette, sky } from "./hours";
import { clamp, rng, TAU } from "./math";
import { css, sandColours } from "./pastel";
import type { Ctx } from "./pencil";
import { onArc, type Arc } from "./views";

/** Draws them and returns where the sun, or the larger moon, is. */
export function drawHeavens(c: Ctx, W: number, arc: Arc, hour: number): [number, number] {
  const ink = css(sandColours(hour).ink);
  const { accent, chalk } = palette(hour);
  const { day, d } = sky(hour);
  c.fillStyle = c.strokeStyle = ink;

  if (chalk) {
    const R = rng(42);
    for (let i = 0; i < W * 0.15; i++) {
      const [x, y, s] = [40 + R() * (W - 80), Math.pow(R(), 1.2) * arc.base, R()];
      c.globalAlpha = 0.2 + s * 0.6;
      c.beginPath();
      c.arc(x, y, 0.35 + s * s * 0.9, 0, TAU);
      c.fill();
    }
  }

  c.lineWidth = 1;
  for (let i = 0; i <= 96; i++) {
    const [x, y] = onArc(arc, i / 96);
    const [x2, y2] = onArc(arc, i / 96 + 0.004);
    const long = i % 8 === 0;
    const s = (long ? 4.5 : 1) / Math.hypot(x2 - x, y2 - y);
    c.globalAlpha = long ? 0.5 : 0.3;
    c.beginPath();
    c.moveTo(x + (y2 - y) * s, y - (x2 - x) * s);
    c.lineTo(x - (y2 - y) * s, y + (x2 - x) * s);
    c.stroke();
  }

  const at = onArc(arc, clamp(d, -0.02, 1.02));
  const r = W < 720 ? 12 : 14;
  if (day) disc(c, ...at, r, accent);
  else {
    disc(c, ...at, r, ink);
    const [x, y] = onArc(arc, clamp(d + 0.115));
    disc(c, x, y - r * 1.1, r * 0.4, ink);
  }
  return at;
}

/** Rubbed in with chalk: not quite round, with the paper showing through. */
function disc(c: Ctx, x: number, y: number, r: number, colour: string) {
  c.save();
  c.globalAlpha = 1;
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  c.arc(x, y, r + 4, 0, TAU);
  c.fill();
  c.globalCompositeOperation = "source-over";
  c.fillStyle = colour;
  c.beginPath();
  for (let a = 0; a < TAU; a += 0.2)
    c.lineTo(x + Math.cos(a) * (r + Math.sin(a * 3 + 1) * 0.25), y + Math.sin(a) * (r + Math.cos(a * 2) * 0.25));
  c.fill();
  c.globalCompositeOperation = "destination-out";
  const R = rng(r * 10);
  for (let i = 0; i < 1.4 * r * r; i++) {
    const [a, q] = [R() * TAU, Math.sqrt(R()) * r];
    c.globalAlpha = R() * 0.32;
    c.fillRect(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.9, 0.9);
  }
  c.restore();
}
