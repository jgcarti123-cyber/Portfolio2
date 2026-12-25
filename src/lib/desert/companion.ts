// Someone goes along with the reader. They are hardly there, no more than a dab of ink; what is seen to walk is the
// long shadow they throw, which turns with the hour like every other shadow on the page.
import { css } from "./pastel";
import type { Ctx } from "./pencil";
import type { Light } from "./sketches";

/** How far the ground is tipped towards the reader, which every shadow follows. */
const TIP = Math.sin(0.4);
/** How long after the reader last did anything they settle down, in seconds. */
export const PATIENCE = 9;

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Which way shadows fall on the ground, and how long they are for something 1px high. */
export function fall({ sky }: Light) {
  const [lx, ly, lz] = sky.L;
  const [x, y] = [-lx / ly, (lz / ly) * TIP];
  return { turn: Math.atan2(y, x), long: Math.hypot(x, y) };
}

/** The shadow they throw, which is never short: which way it lies, and how long it is. */
export function shadowOf(light: Light) {
  const { turn, long } = fall(light);
  return { turn, long: 30 + Math.min(1.6, long) * 10 };
}

/** The light they carry at night. */
function glow(c: Ctx, y: number, r: number, shown: number) {
  const g = c.createRadialGradient(0, y, 0, 0, y, r);
  g.addColorStop(0, `rgba(255,196,120,${0.3 * shown})`);
  g.addColorStop(0.45, `rgba(255,176,96,${0.09 * shown})`);
  g.addColorStop(1, "rgba(255,160,80,0)");
  c.save();
  c.globalCompositeOperation = "lighter";
  c.fillStyle = g;
  c.fillRect(-r, y - r, r * 2, r * 2);
  c.restore();
}

export type Gait = {
  /** How many steps they have taken, with the part of the one they are on. */
  steps: number;
  /** 0 standing, 1 at an easy walk. */
  moving: number;
  /** 0 on their feet, 1 settled down. */
  rest: number;
  /** How clearly they can be seen. */
  shown: number;
  /** On a phone there is no room beside the words, so the shadow falls along the margin. */
  narrow?: boolean;
  /** On sand, where a shadow is dark at night as well. On the dark page it is a pale one. */
  onSand?: boolean;
};

/** Draws them with their feet at the origin, 12px tall. */
export function companion(c: Ctx, light: Light, { steps, moving, rest, shown, narrow = false, onSand = false }: Gait) {
  const { pal, sand } = light;
  const swing = Math.sin(steps * Math.PI) * moving;
  c.save();
  c.globalAlpha = shown;
  if (pal.chalk) glow(c, -5, 20, shown);

  const { turn, long } = shadowOf(light);
  const l = long * (1 - rest * 0.42);
  const pale = pal.chalk && !onSand;
  c.save();
  c.rotate(narrow ? Math.PI / 2 - Math.cos(turn) * 0.13 : turn);
  const fade = c.createLinearGradient(0, 0, l, 0);
  const tone = pale ? sand.cream : sand.deep;
  fade.addColorStop(0, css(tone, pale ? 0.36 : 0.55));
  fade.addColorStop(1, css(tone, pale ? 0.07 : 0.16));
  c.fillStyle = fade;
  // Two legs that swing, a body, a neck and a head, in one shape so that no part is darker than the rest.
  const [a, b] = [1 + swing * 1.3, 1 - swing * 1.3];
  const fork = l * 0.36 * (1 - rest);
  c.beginPath();
  c.moveTo(0, -a - 0.7);
  c.quadraticCurveTo(l * 0.3, -2.1, l * 0.44, -2.3);
  c.quadraticCurveTo(l * 0.66, -2.4, l * 0.8, -1.5);
  c.quadraticCurveTo(l * 0.835, -0.7, l * 0.85, -0.7);
  c.bezierCurveTo(l * 0.87, -2.2, l, -2, l, 0);
  c.bezierCurveTo(l, 2, l * 0.87, 2.2, l * 0.85, 0.7);
  c.quadraticCurveTo(l * 0.835, 0.7, l * 0.8, 1.5);
  c.quadraticCurveTo(l * 0.66, 2.4, l * 0.44, 2.3);
  c.quadraticCurveTo(l * 0.3, 2.1, 0, b + 0.7);
  c.lineTo(0, b - 0.5);
  c.quadraticCurveTo(fork * 0.67, 0.4, fork, 0);
  c.quadraticCurveTo(fork * 0.67, -0.4, 0, -a + 0.5);
  c.closePath();
  c.fill();
  c.restore();

  // Settled down they are lower and a little wider.
  const top = -8.6 + rest * 3.4 - Math.abs(swing) * 0.5;
  const wide = 1.5 + rest * 0.8;
  c.fillStyle = css(sand.ink);
  c.beginPath();
  c.moveTo(-0.7, top);
  c.quadraticCurveTo(-wide, top / 2, -wide, 0);
  c.quadraticCurveTo(0, 0.6, wide, 0);
  c.quadraticCurveTo(wide, top / 2, 0.7, top);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(0, top - 1.8, 1.25, 0, 7);
  c.fill();
  c.restore();
}

/** Settles down once there is nothing to do, slowly, and is up again quickly. */
export const settle = (rest: number, down: boolean, dt: number) => rest + (Number(down) - rest) * (1 - Math.exp(-dt * (down ? 1.8 : 6)));
