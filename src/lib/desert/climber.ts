// Someone wrapped from head to foot goes up the great stair with a lantern, trailing a scarf that is far too long. They
// come out of the dark and wait on the third step until they are asked to go on.
import { clamp, ease, lerp, smooth, TAU } from "./math";
import { css } from "./pastel";
import type { Ctx } from "./pencil";
import type { Scene, Sing, Stage } from "./scene";
import type { Light } from "./sketches";
import { onSheet, STAIR, type Spot } from "./way";

/** Places on the stair: along it, up, and across it. */
type Rung = readonly [along: number, up: number];
const STEPS = Math.round(STAIR.top / STAIR.run);
const RISER = STAIR.rise * STAIR.run;
const HEAD = STEPS * RISER;
/** Every place a foot is put: over the sand, up the steps, and along the landing to just short of the pavilion. */
const RUNGS: Rung[] = [
  ...[-6.2, -5.1, -4, -2.9, -1.8, -0.7].map((x): Rung => [x, 0]),
  ...Array.from({ length: STEPS }, (_, i): Rung => [(i + 0.5) * STAIR.run, (i + 1) * RISER]),
  [25.75, HEAD],
  [26.75, HEAD],
];
const LAST = RUNGS.length - 1;
/** The third step. */
const WAIT = 8;
const rung = (i: number) => RUNGS[clamp(i, 0, LAST)];

/** How tall they are, in px. They are drawn 20 units tall, facing right, with their feet at the origin. */
const TALL = { wide: 28, phone: 22 };
const unit = ({ phone }: Stage) => (phone ? TALL.phone : TALL.wide) / 20;
/** How many metres of scarf there are, and what is left of it when it is wound up. */
const SCARF = [10.5, 0.5];
/** They look round for this long when they are stopped on the way, in seconds. */
const LOOK = 1.5;
/** How long it takes from the last step until the light goes out, and from then until they are back. */
const ENDING = 4.4;
const AWAY = 2.6;
const TUNE = [0, 4, 7, 9, 12, 7];

const [COS, SIN] = [Math.cos(STAIR.turn), Math.sin(STAIR.turn)];
const outside = (x: number, y: number, z = 0): Spot => [
  STAIR.foot[0] + COS * x - SIN * z,
  y,
  STAIR.foot[2] + SIN * x + COS * z,
];

/** How high the stair is, its edges a little softened, the way cloth lies over it. */
function under(x: number) {
  let sum = 0;
  for (let k = -2; k <= 2; k++) {
    const at = x + k * 0.07;
    if (at >= 0) sum += Math.min(STEPS, Math.floor(at / STAIR.run) + 1) * RISER;
  }
  return sum / 5;
}

export function climber(sing: Sing): Scene {
  let time = 0;
  /** How far they are, in rungs, how many they take in a second, and how far they mean to go. */
  let at = 0;
  let pace = 0;
  let goal = 0;
  let speed = 0;
  let met = false;
  let sent = false;
  /** How clearly they can be seen, and how brightly the lantern burns. */
  let shown = 0;
  let lit = 0;
  /** How far they have turned to the reader, and for how much longer they look. */
  let turn = 0;
  let stare = 0;
  /** Seconds since they got to the top, and since they went out. Below 0, not yet. */
  let ended = -1;
  let gone = -1;
  let wound = 0;
  let swing = 0;
  let swinging = 0;

  const begin = () => {
    at = pace = speed = shown = lit = wound = swinging = 0;
    goal = WAIT;
    ended = gone = -1;
    sent = false;
    swing = 0.1;
  };
  const meet = () => {
    if (met) return;
    met = true;
    begin();
  };

  /** Where they are between two rungs. */
  const place = () => {
    const i = Math.floor(at);
    const part = at - i;
    const [a, b] = [rung(i), rung(i + 1)];
    const up = b[1] > a[1];
    const bob = Math.sin(Math.PI * part) * (up ? 0.03 : 0.1);
    return {
      i,
      part,
      x: lerp(a[0], b[0], 0.45 * part + 0.55 * smooth(0, 1, part)),
      y: (up ? lerp(a[1], b[1], smooth(0.06, 0.66, part)) : a[1]) + bob,
    };
  };

  /** The hand that holds the lantern, raised while they look round, and the lantern under it. */
  const lamp = () => {
    const raised = stare > 0 ? smooth(0, 0.35, LOOK - stare) * smooth(0, 0.35, stare) : 0;
    const hand: Point = [lerp(6.6, 5.4, raised), -9.6 - raised * 4.2 - Math.sin(place().part * Math.PI) * 0.4];
    return { hand, flame: [hand[0] + Math.sin(swing) * 3.6, hand[1] + Math.cos(swing) * 3.6] as Point };
  };

  const walk = (dt: number) => {
    const left = goal - at;
    pace = ease(pace, stare > 0 || left < 0.001 ? 0 : Math.min(1, 0.28 + left * 0.9) / 0.54, dt, 5);
    // Whoever stops halfway up a step finishes it first.
    if (stare > 0 && pace < 0.3 && at % 1 > 0.02) pace = Math.max(pace, 0.9 * (1 - (at % 1)));
    const before = Math.floor(at);
    at = Math.min(goal, at + pace * dt);
    if (goal - at < 0.004) at = goal;
    const step = Math.floor(at);
    if (step !== before && sent && step > 5) sing(TUNE[step % 6] - 12 + Math.floor(step / 6) * 2);
  };

  return {
    arrive: meet,
    tap() {
      meet();
      if (ended >= 0 || gone >= 0) return;
      if (sent) stare = LOOK;
      else {
        sent = true;
        goal = LAST;
        sing(-5);
      }
    },
    step(dt) {
      time += dt;
      if (!met || dt <= 0) return;
      if (gone >= 0) {
        gone += dt;
        lit = ease(lit, 0, dt, 5);
        shown = ease(shown, 0, dt, 3.2);
        if (gone > AWAY) begin();
        return;
      }
      const from = place().x;
      shown = ease(shown, 1, dt, 1.6);
      lit = ease(lit, 1, dt, 2.2);
      stare = Math.max(0, stare - dt);
      walk(dt);
      // While they wait they look round now and then, to see if anyone is there.
      const look = stare > 0 || ended > 0.5 ? 1 : at >= goal && !sent ? smooth(-0.2, 0.3, Math.sin(time * 0.55)) : 0;
      turn = ease(turn, look, dt, 4.5);
      // The lantern swings with the walk.
      const now = (place().x - from) / dt;
      const push = clamp((now - speed) / dt, -14, 14);
      speed = now;
      swinging += (-swing * 30 - swinging * 1.7 - push * 0.16) * dt;
      swing = clamp(swing + swinging * dt, -0.55, 0.55);
      if (sent && at >= LAST) {
        ended = Math.max(0, ended) + dt;
        wound = smooth(0.2, 3, ended);
        if (ended > ENDING) {
          gone = 0;
          ended = -1;
          sing(-12);
        }
      }
    },
    still() {
      met = true;
      begin();
      at = WAIT;
      shown = lit = 1;
      swing = 0;
    },
    awake: () => met,
    stirs: () => met && (at < goal || stare > 0 || gone >= 0 || lit < 0.98 || Math.abs(swinging) > 0.02),
    moving(stage) {
      const { x, y } = place();
      const m = unit(stage) / stage.lie.px;
      const [fx, fy] = lamp().flame;
      const glow = lit * (stage.light.pal.chalk ? 1 : 0.55);
      return {
        uLamp: [4, [x + fx * m * 0.95, y - fy * m, -0.3, glow]],
        uWho: [4, [...outside(x, y), met ? shown : 0]],
        uTall: [1, [19 * m]],
      };
    },
    draw(page, stage) {
      if (!met || shown < 0.01) return;
      const { light, lie } = stage;
      const u = unit(stage);
      const m = u / lie.px;
      const { x, y, i, part } = place();
      const spot = (sx: number, sy: number, sz = 0) => onSheet(lie, outside(sx, sy, sz));
      const feet = spot(x, y);
      // To fade in they are drawn whole first, or their arm would show through their coat.
      const whole = shown > 0.985;
      const c = whole ? page : spare(page);
      const { hand, flame } = lamp();
      const dress = clothes(c, light, flame);
      const climbing = clamp(speed / 2);
      c.save();
      scarf(c, dress, { x, y, m, time, wound }, spot);

      const foot = (a: Rung, b: Rung, k: number) =>
        spot(
          lerp(a[0], b[0], smooth(0.1, 0.85, k)),
          lerp(a[1], b[1], smooth(0, 0.55, k)) + Math.sin(Math.PI * k) * 0.12,
        );
      const together = at >= goal;
      leg(c, dress, u, feet, together ? [feet[0] - 1.6 * u, feet[1]] : foot(rung(i - 1), rung(i + 1), part), -0.9);
      leg(c, dress, u, feet, together ? [feet[0] + 1.9 * u, feet[1]] : foot(rung(i), rung(i), 0), 0.9);

      c.translate(feet[0], feet[1]);
      c.scale(u, u);
      const step = Math.sin(part * Math.PI);
      c.save();
      c.translate(0, -step * 0.35 * climbing);
      c.rotate(climbing * 0.055 + step * 0.02);
      figure(c, dress, { hem: -climbing * 1.1, turn, hand });
      c.restore();
      lantern(c, dress, hand, { swing, lit, time });
      c.restore();
      if (whole) return;
      page.save();
      page.setTransform(1, 0, 0, 1, 0, 0);
      page.globalAlpha = shown;
      page.drawImage(c.canvas, 0, 0);
      page.restore();
    },
  };
}

// ---- drawing them ----------------------------------------------------------------------------------------

type Point = [number, number];
type Clothes = {
  night: boolean;
  ink: string;
  accent: string;
  coat: CanvasGradient;
  wool: string | CanvasGradient;
  seam: string;
};

let sheet: HTMLCanvasElement | undefined;
/** An empty sheet like this one, off the page. */
function spare(like: Ctx) {
  sheet ??= document.createElement("canvas");
  const { width, height } = like.canvas;
  if (sheet.width !== width || sheet.height !== height) [sheet.width, sheet.height] = [width, height];
  const c = sheet.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, width, height);
  c.setTransform(like.getTransform());
  c.lineCap = c.lineJoin = "round";
  return c;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a: string, b: string, t: number) => {
  const to = rgb(b);
  const [r, g, bl] = rgb(a).map((v, i) => lerp(v, to[i], t));
  return css([r, g, bl]);
};
const hex = (c: readonly number[]) =>
  "#" +
  c
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

function around(c: Ctx, [x, y]: Point, stops: [number, string][]) {
  const g = c.createRadialGradient(x, y, 0.5, x, y, 24);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
}

/** What they wear is warm only close to the lantern and blue everywhere else. By day it is ink. */
function clothes(c: Ctx, { pal, sand }: Light, flame: Point): Clothes {
  const ink = hex(sand.ink);
  if (!pal.chalk) {
    const coat = around(c, flame, [
      [0, mix(ink, "#d98a5c", 0.42)],
      [0.24, mix(ink, "#8d5a6a", 0.2)],
      [0.5, ink],
    ]);
    return { night: false, ink, accent: pal.accent, coat, wool: pal.accent, seam: "rgba(168,158,205,.42)" };
  }
  return {
    night: true,
    ink: "#232b4c",
    accent: pal.accent,
    coat: around(c, flame, [
      [0, "#ffdca6"],
      [0.13, "#e2a184"],
      [0.27, "#90698a"],
      [0.46, "#515788"],
      [0.72, "#35457a"],
      [1, "#2e3d6c"],
    ]),
    wool: around(c, flame, [
      [0, "#ffc083"],
      [0.25, "#ea8a50"],
      [0.55, "#b25f50"],
      [1, "#6b4668"],
    ]),
    seam: "rgba(24,32,68,.5)",
  };
}

function leg(
  c: Ctx,
  { night, ink }: Clothes,
  u: number,
  feet: readonly number[],
  [x, y]: readonly number[],
  side: number,
) {
  c.strokeStyle = c.fillStyle = night ? "#2f3c69" : ink;
  c.lineWidth = 2.7 * u;
  c.beginPath();
  c.moveTo(feet[0] + side * u, feet[1] - 3.4 * u);
  c.lineTo(x, y - 1.1 * u);
  c.stroke();
  c.beginPath();
  c.ellipse(x + 0.35 * u, y - 0.75 * u, 1.55 * u, 0.9 * u, 0, 0, TAU);
  c.fill();
}

/** From the crown of their head down to the shoulder at the back. */
function crown(c: Ctx) {
  c.moveTo(0.9, -20.6);
  c.bezierCurveTo(-1.9, -20.9, -3.2, -18.6, -2.7, -16.2);
}
/** And up again at the front. */
function brow(c: Ctx) {
  c.bezierCurveTo(3.2, -14.6, 4.3, -16.4, 3.9, -18);
  c.bezierCurveTo(3.5, -19.7, 2.4, -20.5, 0.9, -20.6);
}

/** Thin and upright, with a cloth wound round their head and nobody to be seen in it. */
function figure(c: Ctx, k: Clothes, { hem, turn, hand: [hx, hy] }: { hem: number; turn: number; hand: Point }) {
  c.fillStyle = k.coat;
  c.beginPath();
  crown(c);
  c.quadraticCurveTo(-2.3, -14.6, -2.5, -12.8);
  c.bezierCurveTo(-3.1, -9, -4.5 + hem, -5, -4.7 + hem, -0.6);
  c.bezierCurveTo(-2 + hem, 0.3, 1.6 + hem, 0.3, 3.7 + hem * 0.7, -0.6);
  c.bezierCurveTo(3.4 + hem * 0.4, -5.6, 3, -9.4, 2.3, -12.8);
  brow(c);
  c.fill();
  // The moon along their back.
  if (k.night) {
    c.strokeStyle = "rgba(176,192,232,.5)";
    c.lineWidth = 0.45;
    c.beginPath();
    c.moveTo(-2.4, -13);
    c.bezierCurveTo(-3.1, -9, -4.5 + hem, -5, -4.6 + hem, -0.8);
    c.moveTo(0.6, -20.6);
    c.bezierCurveTo(-2, -20.7, -3.1, -18.6, -2.7, -16.2);
    c.stroke();
  }
  // An arm under the cloth, holding out the light.
  c.beginPath();
  c.moveTo(1.4, -11.6);
  c.quadraticCurveTo(4.4, hy - 1.6, hx + 0.5, hy - 0.4);
  c.quadraticCurveTo(hx + 0.6, hy + 0.5, hx - 0.5, hy + 0.7);
  c.quadraticCurveTo(4.4, -6.8, 3.4, -3.8);
  c.lineTo(1.6, -6);
  c.closePath();
  c.fill();

  c.save();
  c.beginPath();
  crown(c);
  c.lineTo(-2.5, -13);
  c.lineTo(3, -13);
  brow(c);
  c.clip();
  c.fillStyle = "#10142a";
  c.beginPath();
  c.ellipse(lerp(2.25, 0.35, turn), -16.4, 1.25, 2.1, 0.16, 0, TAU);
  c.fill();
  c.restore();

  c.strokeStyle = k.seam;
  c.lineWidth = 0.4;
  c.beginPath();
  c.moveTo(-2.7, -17.8);
  c.quadraticCurveTo(-0.6, -20, 2.4, -19.6);
  c.moveTo(-2.7, -16);
  c.quadraticCurveTo(-1.4, -18.4, 0.8, -18.9);
  c.moveTo(-0.7, -10.6);
  c.quadraticCurveTo(-1.6 + hem * 0.6, -5.6, -1.9 + hem, -0.6);
  c.moveTo(1.2, -8.2);
  c.quadraticCurveTo(1 + hem * 0.4, -5, 1.2 + hem, -0.4);
  c.stroke();

  // The scarf where it goes round their neck.
  c.fillStyle = k.wool;
  c.beginPath();
  c.moveTo(-2.9, -14.6);
  c.bezierCurveTo(-1, -13.4, 1.6, -13.8, 3.1, -14.9);
  c.bezierCurveTo(3.9, -13.9, 3.6, -12, 2.6, -11.5);
  c.bezierCurveTo(0.8, -10.8, -1.6, -11, -2.7, -11.9);
  c.bezierCurveTo(-3.4, -12.8, -3.4, -14, -2.9, -14.6);
  c.fill();
  c.strokeStyle = k.night ? "rgba(60,34,74,.5)" : "rgba(110,30,30,.4)";
  c.beginPath();
  c.moveTo(-3, -13);
  c.quadraticCurveTo(0.4, -11.9, 3.4, -13.4);
  c.stroke();
}

/** The rest of the scarf: down their back and over the steps they have climbed. */
function scarf(
  c: Ctx,
  { night, accent }: Clothes,
  { x, y, m, time, wound }: { x: number; y: number; m: number; time: number; wound: number },
  spot: (x: number, y: number, z?: number) => readonly number[],
) {
  const long = lerp(SCARF[0], SCARF[1], wound);
  const n = Math.max(5, Math.round(long * 8.6));
  const parts = Array.from({ length: n + 1 }, (_, i) => {
    const d = (i / n) * long;
    const px = x - d - 0.15;
    const ground = under(px) + 0.05;
    const down = smooth(0, 2.1 * (1 - wound * 0.6), d);
    const flutter = Math.sin(d * 3 - time * 3.4) * 0.16 * Math.sin(Math.PI * clamp(d / 2.1));
    const h = lerp(y + 13.4 * m, ground, down) + flutter;
    const wide = lerp(0.2, 0.44, smooth(0, 1.4, d));
    const z = Math.sin(px * 0.8) * 0.16 * down;
    const lies = Math.max(h, ground);
    return { a: spot(px, lies, z - wide), b: spot(px, lies, z + wide), px, h, d };
  });
  c.lineWidth = 0.6;
  for (let i = n; i > 0; i--) {
    const [p, q] = [parts[i], parts[i - 1]];
    // Lit where it lies on a step, in shade where it falls to the next.
    const drop = clamp(((q.h - p.h) / Math.max(0.01, q.px - p.px)) * 0.34);
    const lamplit = hex(rgb("#c96a50").map((v, j) => lerp(v, rgb("#ffb26e")[j], Math.exp(-p.d * 0.55))));
    c.fillStyle = c.strokeStyle = night ? mix(lamplit, "#4d4470", drop * 0.72) : mix(accent, "#8d3a4a", drop * 0.62);
    c.beginPath();
    for (const [px, py] of [p.a, p.b, q.b, q.a]) c.lineTo(px, py);
    c.closePath();
    c.fill();
    c.stroke();
  }
}

type Burning = { swing: number; lit: number; time: number };
function lantern(c: Ctx, { night, ink }: Clothes, [x, y]: Point, { swing, lit, time }: Burning) {
  c.save();
  c.translate(x, y);
  const [gx, gy] = [Math.sin(swing) * 3.6, Math.cos(swing) * 3.6];
  const r = (night ? 20 : 8) * (1 + Math.sin(time * 7) * 0.02 + Math.sin(time * 11.3) * 0.015);
  const halo = c.createRadialGradient(gx, gy, 0, gx, gy, r);
  halo.addColorStop(0, `rgba(255,206,136,${0.52 * lit})`);
  halo.addColorStop(0.25, `rgba(255,182,104,${0.17 * lit})`);
  halo.addColorStop(1, "rgba(255,170,90,0)");
  c.save();
  if (night) c.globalCompositeOperation = "lighter";
  c.fillStyle = halo;
  c.fillRect(gx - r, gy - r, 2 * r, 2 * r);
  c.restore();

  c.rotate(-swing);
  c.strokeStyle = ink;
  c.lineWidth = 0.45;
  c.beginPath();
  c.arc(0, 1, 0.95, Math.PI, 0);
  c.stroke();
  const glass = c.createRadialGradient(0, 3.9, 0.2, 0, 3.6, 2.6);
  glass.addColorStop(0, mix("#6a6482", "#fffbe8", lit));
  glass.addColorStop(0.45, mix("#555374", "#ffe2a0", lit));
  glass.addColorStop(1, mix("#454768", "#f5a452", lit));
  c.fillStyle = glass;
  c.beginPath();
  c.moveTo(-1.05, 1.9);
  c.quadraticCurveTo(-2.1, 3.6, -1.25, 5.2);
  c.lineTo(1.25, 5.2);
  c.quadraticCurveTo(2.1, 3.6, 1.05, 1.9);
  c.fill();
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(-1.55, 2.1);
  c.quadraticCurveTo(-0.5, 1.6, 0, 0.6);
  c.quadraticCurveTo(0.5, 1.6, 1.55, 2.1);
  c.fill();
  c.fillRect(-1.4, 5, 2.8, 0.6);
  c.restore();
}
