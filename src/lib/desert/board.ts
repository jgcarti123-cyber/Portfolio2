// The Connect 4 board: a slab standing in the sand with seven slots along its top. Coins fall down behind its face
// and are seen through the holes.
import { css, hex, LIGHT, type Rgb } from "./light";
import { clamp, noise, TAU } from "./math";
import type { Ctx } from "./pencil";
import { mix, rub, step, tooth } from "./rubbed";

const COLS = 7;
const ROWS = 6;

/** Where everything on the board is, on a sheet W wide. `side` matches .columns in desert.css. */
export function boardPlan(W: number) {
  const side = W * 0.06;
  const gap = (W - side * 2) / COLS;
  const top = gap * 1.14;
  const first = top + gap * 0.6;
  const row = gap * 0.95;
  const bottom = first + row * (ROWS - 1) + gap * 0.66;
  return {
    side,
    gap,
    /** The face of the slab. */
    top,
    bottom,
    /** Radius of a hole, and of the coin that fills it. */
    hole: gap * 0.425,
    /** Height at which a coin is held above the slots. */
    held: gap * 0.56,
    x: (col: number) => side + gap * (col + 0.5),
    y: (r: number) => first + row * r,
    H: bottom + gap * 0.62,
  };
}
export type Plan = ReturnType<typeof boardPlan>;

/** The column under a point on the sheet; past the sides counts as the nearest one. */
export const columnAt = (p: Plan, x: number) => clamp(Math.floor((x - p.side) / p.gap), 0, COLS - 1);

const { sand } = LIGHT;
/** Which side the light comes from: -1 is the left. */
const TO_LIGHT = Math.sign(LIGHT.sun[0]);
/** Lit and shaded colours of a player's coin: gold for the first, ember for the second. */
const COINS: [Rgb, Rgb][] = [
  [hex("#ffe08e"), hex("#f0a630")],
  [hex("#f0673f"), hex("#c33a2c")],
];
/** The slab's own colours, from its top to its foot. */
const [HIGH, LOW] = [mix(sand.violet, sand.cream, 0.42), mix(sand.violet, sand.deep, 0.2)];

const kept = new Map<string, HTMLCanvasElement>();
function keep(key: string, make: () => HTMLCanvasElement) {
  let cv = kept.get(key);
  if (!cv) {
    if (kept.size > 24) kept.clear();
    kept.set(key, (cv = make()));
  }
  return cv;
}

/** A coin, centred on x, y. Coins are always in full light, so whose is whose can be seen at a glance. */
export function drawCoin(c: Ctx, player: number, x: number, y: number, r: number) {
  const scale = c.getTransform().a;
  const size = Math.ceil(r * 2.16 * scale);
  const cv = keep(`coin ${player} ${size}`, () => {
    const [lit, dark] = COINS[player - 1];
    const R = size / 2.16;
    return rub(size, size, (px, py, g) => {
      const [dx, dy] = [px / R - 1.08, py / R - 1.08];
      const d = Math.hypot(dx, dy);
      if (d > 1.06) return null;
      const lean = dx * TO_LIGHT * 0.8 - dy;
      const face = mix(dark, lit, 0.15 + 0.85 * step(-1.1, 0.8, lean + g * 0.5));
      // A groove runs round it.
      const groove = step(0.09, 0.02, Math.abs(d - 0.8)) * 0.55;
      return [mix(face, lean > 0 ? dark : lit, groove), step(1.02, 0.95, d + g * 0.04)];
    });
  });
  const w = size / scale;
  c.drawImage(cv, x - w / 2, y - w / 2, w, w);
}

/** Which hole a point is nearest, how far from its middle (1 is its edge), and how far that side leans to the light. */
function nearHole(p: Plan, x: number, y: number) {
  const col = columnAt(p, x);
  const r = clamp(Math.round((y - p.y(0)) / (p.y(1) - p.y(0))), 0, ROWS - 1);
  const [dx, dy] = [x - p.x(col), y - p.y(r)];
  const d = Math.hypot(dx, dy) / p.hole;
  return { d, lean: (dx * TO_LIGHT * 0.8 - dy) / (p.hole * Math.max(d, 0.2)) };
}

/** The shadow the slab throws into its empty holes. Drawn under the coins, so it never dulls them. */
export function drawHoles(c: Ctx, W: number, p: Plan) {
  const scale = c.getTransform().a;
  const [w, h] = [Math.round(W * scale), Math.round(p.H * scale)];
  const cv = keep(`holes ${w}`, () => {
    const shade = mix(LOW, sand.deep, 0.8);
    return rub(w, h, (px, py, g) => {
      const { d, lean } = nearHole(p, px / scale, py / scale);
      if (d > 1.05) return null;
      const dark = step(0.7, 1.02, d + lean * 0.2 + g * 0.12) * step(-0.5, 0.7, lean);
      return dark > 0.02 ? [shade, dark * 0.6] : null;
    });
  });
  c.drawImage(cv, 0, 0, W, p.H);
}

/** The slab with its holes, and the sand it stands in. Drawn over the coins. */
export function drawFace(c: Ctx, W: number, p: Plan) {
  const scale = c.getTransform().a;
  const [w, h] = [Math.round(W * scale), Math.round(p.H * scale)];
  const cv = keep(`face ${w}`, () => {
    const edge = mix(sand.violet, sand.cream, 0.8);
    const ground = mix(sand.peach, sand.coral, 0.35);
    // A little past the outer columns, so that there is as much slab beside the holes as between them.
    const [x0, x1] = [p.side - p.gap * 0.1, W - p.side + p.gap * 0.1];
    const round = p.gap * 0.2;
    /** How far outside the slab a point is. */
    const outside = (x: number, y: number) => {
      const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + round;
      const qy = Math.abs(y - (p.top + p.bottom) / 2) - (p.bottom - p.top) / 2 + round;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - round;
    };
    return rub(w, h, (px, py, g) => {
      const [x, y] = [px / scale, py / scale];
      // Sand has drifted up against its foot, higher at the corners.
      const along = Math.abs(x / W - 0.5) * 2;
      const drift =
        p.bottom - p.gap * (0.1 + 0.16 * step(0.55, 0.95, along)) + (noise(x * 0.045, 7) - 0.5) * p.gap * 0.22;
      if (y > drift) {
        const down = (y - drift) / (p.H - drift);
        const away = (x / W - 0.5) * -TO_LIGHT;
        const shadow = step(0.5, 0.05, down) * step(-0.75, 0.3, away + g * 0.3);
        const ripple = Math.max(0, Math.sin(y * 1.5 + noise(x * 0.04, y * 0.1) * 6)) * 0.12;
        const colour = mix(
          mix(ground, sand.cream, step(0.12, 0, down) * 0.55 + g * 0.2 + 0.1),
          sand.violet,
          shadow * 0.45 + ripple,
        );
        const body =
          Math.min((1 - down) * 1.7, (Math.min(x, W - x) / (W * 0.1)) * 1.2) -
          0.4 +
          (noise(x * 0.05, y * 0.08) - 0.5) * 0.6;
        return [colour, step(0, 0.7, body + g * 0.5) * tooth(px, py, g)];
      }
      const out = clamp(0.5 - outside(x, y) * scale);
      // The slab's thickness, on the side the light doesn't reach.
      const behind = clamp(0.5 - outside(x + TO_LIGHT * p.gap * 0.11, y - p.gap * 0.05) * scale);
      const thick = mix(LOW, sand.deep, 0.62);
      if (!out) return behind ? [thick, behind * (0.96 + g * 0.08)] : null;
      const { d, lean } = nearHole(p, x, y);
      if (d < 1) return null;
      const t = (y - p.top) / (p.bottom - p.top) + g * 0.42 + (noise(x * 0.03, y * 0.03) - 0.5) * 0.3;
      let colour = mix(HIGH, LOW, step(-0.05, 1.05, t));
      const rim = step(1.12, 1.02, d + g * 0.05);
      colour =
        lean < 0
          ? mix(colour, edge, rim * step(0, 0.9, -lean) * 0.7)
          : mix(colour, sand.deep, rim * step(0, 0.9, lean) * 0.3);
      const lip = Math.max(
        step(2.6, 0.8, y - p.top + g * 1.4),
        step(2.6, 0.8, (TO_LIGHT > 0 ? x1 - x : x - x0) + g * 1.4),
      );
      colour = mix(colour, edge, lip * 0.7);
      return [
        mix(thick, colour, behind ? out : 1),
        Math.max(out, behind) * (0.95 + g * 0.08) * (0.9 + 0.1 * tooth(px, py, g)),
      ];
    });
  });
  c.drawImage(cv, 0, 0, W, p.H);
}

/** A dashed ring just inside the rim of the hole a coin would land in, in that player's colour. */
export function drawAim(c: Ctx, p: Plan, x: number, y: number, player: number) {
  c.strokeStyle = css(COINS[player - 1][1]);
  c.lineWidth = p.gap * 0.06;
  const r = p.hole - c.lineWidth / 2;
  // Fourteen dashes, evenly round.
  const dash = (TAU * r) / 14;
  c.setLineDash([dash * 0.58, dash * 0.42]);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.setLineDash([]);
}

/** A bright rim round one of the four that won. */
export function drawWon(c: Ctx, p: Plan, x: number, y: number) {
  c.strokeStyle = css(sand.cream);
  c.lineWidth = p.gap * 0.07;
  c.beginPath();
  c.arc(x, y, p.hole * 1.05, 0, TAU);
  c.stroke();
}
