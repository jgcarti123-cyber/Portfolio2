// The dog at the oasis runs round the water after a light it can't catch: a firefly by night and a butterfly by day.
// Wherever someone touches the ground the light goes, and the dog goes too. The cat stays where it is.
import { Dog, drawDog, silhouette, type Aim } from "./dog";
import { clamp, ease, lerp, rng, smooth, TAU } from "./math";
import { css } from "./pastel";
import type { Ctx } from "./pencil";
import { cat } from "./pets";
import type { Scene, Sing, Stage } from "./scene";
import type { Light } from "./sketches";
import { CAT, DOG, onSheet, pool, type Spot } from "./way";

type Flat = [x: number, z: number];

// ---- the way round the water -----------------------------------------------------------------------------

/** What stands on the bank, in places-shaders.ts: where, and how far it reaches. */
const ROCKS = [
  [23.4, -7.4, 2.4, 1.7],
  [26.9, -6.8, 1.9, 1.4],
  [-9.4, 8.9, 2.2, 1.5],
  [-6.5, 9.5, 1.2, 1],
  [-22.8, 7.2, 2.6, 1.7],
  [18.4, 7.6, 2.7, 1.8],
  [13.2, 9.2, 1.7, 1.3],
  [-16.8, 9, 1.9, 1.3],
  // And the palms that are near enough.
  [-19, 7.6, 0.6, 0.6],
  [16, 8.6, 0.6, 0.6],
  [20.4, 7, 0.6, 0.6],
];
/** How much room the dog wants beside a rock. */
const ROOM = 0.75;
/** Closer to the water than this it doesn't go. */
const DRY = 0.75;
/** From one place of the way to the next, in metres. */
const APART = 0.25;

/** How far it is to the nearest rock; below 0 is too close. */
export const roomAt = (x: number, z: number) =>
  Math.min(
    ...ROCKS.map(([rx, rz, a, b]) => {
      const [w, d] = [a + ROOM, b + ROOM];
      return (Math.hypot((x - rx) / w, (z - rz) / d) - 1) * Math.min(w, d);
    }),
  );

/** Which way is out of the water, and how far away it is. */
function outOf(x: number, z: number) {
  const w = pool(x, z);
  const [gx, gz] = [pool(x + 0.1, z) - w, pool(x, z + 0.1) - w];
  const g = Math.hypot(gx, gz) || 1;
  return { w, nx: gx / g, nz: gz / g };
}

/** The same loop with its places evenly spaced. `flat` is how much a metre away from the reader counts. */
function even(loop: Flat[], flat = 1): Flat[] {
  const out: Flat[] = [];
  let left = 0;
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length];
    const long = Math.hypot(b[0] - a[0], (b[1] - a[1]) * flat);
    for (; left < long; left += APART) out.push([lerp(a[0], b[0], left / long), lerp(a[1], b[1], left / long)]);
    left -= long;
  });
  return out;
}

/** The edge of the water, or how far from it one can walk with this much ground to spare. */
function shoreline(clear: number): Flat[] {
  const [mx, mz] = [-1, -2.4];
  const raw = Array.from({ length: 720 }, (_, i): Flat => {
    const [dx, dz] = [Math.cos((i / 720) * TAU), Math.sin((i / 720) * TAU)];
    let r = 40;
    while (pool(mx + dx * r, mz + dz * r) < clear) r += 2;
    while (r > 0 && pool(mx + dx * r, mz + dz * r) >= clear) r -= 0.25;
    return [mx + dx * r, mz + dz * r];
  });
  const soft = raw.map((_, i): Flat => {
    let [x, z, w] = [0, 0, 0];
    for (let k = -14; k <= 14; k++) {
      const much = Math.exp((-k * k) / 70);
      const p = raw[(i + k + raw.length) % raw.length];
      x += p[0] * much;
      z += p[1] * much;
      w += much;
    }
    return [x / w, z / w];
  });
  return even(soft, 0.7);
}

/** All the way round, on dry land and clear of the rocks. */
export function wayRound(): Flat[] {
  let loop = shoreline(1.35);
  const n = loop.length;
  for (let k = 0; k < 60; k++)
    loop = loop.map(([px, pz], i): Flat => {
      const [a, b] = [loop[(i + n - 5) % n], loop[(i + 5) % n]];
      let x = lerp(px, (a[0] + b[0]) / 2, 0.5);
      let z = lerp(pz, (a[1] + b[1]) / 2, 0.5);
      const { w, nx, nz } = outOf(x, z);
      if (w < 1.1) {
        x += nx * 0.12;
        z += nz * 0.12;
      }
      const room = roomAt(x, z);
      if (room < 0) {
        const aside = 0.12 - room * 0.6;
        // Round the outside of the stones on the right, and between the water and all the others.
        if (x > 19 && z < -2) {
          const far = Math.hypot(x - 17, z + 3);
          x += ((x - 17) / far) * aside;
          z += ((z + 3) / far) * aside;
        } else z -= aside;
      }
      return [x, z];
    });
  // Smoother still. The stone of the cat stands right at the water: there it brushes past rather than get its feet wet.
  for (let k = 0; k < 14; k++)
    loop = loop.map(([px, pz], i): Flat => {
      const [a, b] = [loop[(i + n - 3) % n], loop[(i + 3) % n]];
      const [x, z] = [(2 * px + a[0] + b[0]) / 4, (2 * pz + a[1] + b[1]) / 4];
      const { w, nx, nz } = outOf(x, z);
      const out = Math.max(0, DRY - w);
      return [x + nx * out, z + nz * out];
    });
  return even(loop);
}

let known: { way: Flat[]; water: Flat[] } | undefined;
/** Worked out once, when the oasis is first seen. */
const bank = () => (known ??= { way: wayRound(), water: shoreline(0) });

// ---- the chase -------------------------------------------------------------------------------------------

/** Px to a unit of the dog, which sits 12 of them high. */
const unit = ({ phone }: Stage) => (phone ? 13 : 17) / 12;
/** How long prints last, and how long the light stays where it was sent, in seconds. */
const PRINTS = 7;
const SENT = 6;

type Grain = { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; long: number };
type Mode = "rest" | "run" | "back" | "stop" | "sent";

export function chase(sing: Sing): Scene {
  const random = rng(23);
  let dog: Dog | null = null;
  let met = false;
  let time = 0;
  let mode: Mode = "rest";
  /** Seconds since it last did something else, until it does again, and left of what it is doing now. */
  let clock = 0;
  let next = 4;
  let hold = 0;
  /** Which way round it runs. */
  let dir = 1;
  /** Where the light was sent, for how much longer, how often the dog has jumped at it, and since when it is up. */
  let sentTo: Spot = [0, 0, 0];
  let sent = 0;
  let leaps = 0;
  let startled = 9;
  const fly = { at: [6, 3, 8] as Spot, v: [0, 0, 0] as Spot };
  let prints: { x: number; z: number; t: number }[] = [];
  let dust: Grain[] = [];

  const on = (i: number) => {
    const { way } = bank();
    return way[((Math.floor(i) % way.length) + way.length) % way.length];
  };
  const nearest = (x: number, z: number) => {
    let [best, least] = [0, Infinity];
    bank().way.forEach((p, i) => {
      const far = Math.hypot(p[0] - x, p[1] - z);
      if (far < least) [best, least] = [i, far];
    });
    return best;
  };
  /** How many places it is from one to another, the short way round. */
  const between = (a: number, b: number) => {
    const n = bank().way.length;
    return ((((b - a) % n) + n * 1.5) % n) - n / 2;
  };

  /** Puts the dog where it waits, sitting. */
  const place = (stage: Stage) => {
    const i = nearest(DOG[0], DOG[2]);
    const [p, q] = [on(i), on(i + 4)];
    dog = new Dog(unit(stage) / stage.lie.px, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]));
    dog.sit = 1;
    for (let k = 0; k < 40; k++) dog.step(1 / 60, { x: p[0], z: p[1], speed: 0 });
    mode = "rest";
    hold = 0.9;
    fly.at = [p[0] + 3, 3.4, p[1] - 0.5];
    return dog;
  };

  const puff = (x: number, z: number, n: number, hard: number) => {
    for (let i = 0; i < n; i++)
      dust.push({
        x: x + (random() - 0.5) * 0.5,
        y: 0.05,
        z: z + (random() - 0.5) * 0.4,
        vx: (random() - 0.5) * 2.4 * hard,
        vy: (0.6 + random() * 1.7) * hard,
        vz: (random() - 0.5) * 1.2 * hard,
        t: 0,
        long: 0.35 + random() * 0.4,
      });
  };

  /** The light is drawn to a place, but it flutters. */
  const drift = (dt: number, to: Spot, pull: number) => {
    const flutter = [
      Math.sin(time * 2.7) * 5 + Math.sin(time * 6.1) * 5,
      Math.sin(time * 3.7 + 1) * 6 + Math.sin(time * 7.3) * 4,
      Math.cos(time * 2.1) * 4,
    ];
    flutter.forEach((push, i) => {
      fly.v[i] += ((to[i] - fly.at[i]) * pull + push - fly.v[i] * 1.7 * Math.sqrt(pull)) * dt;
      fly.at[i] += fly.v[i] * dt;
    });
    fly.at[1] = Math.max(0.7, fly.at[1]);
  };

  /** What the dog does next. */
  const play = (d: Dog, dt: number): { aim: Aim; sit: boolean; bow: boolean } => {
    const i = nearest(d.x, d.z);
    const face = Math.atan2(fly.at[2] - d.z, fly.at[0] - d.x);
    const here: Aim = { x: d.x, z: d.z, speed: 0, face };
    /** Along the way, looking further ahead the faster it goes. */
    const along = (speed: number): Aim => {
      const [x, z] = on(i + dir * (9 + d.v * 0.9));
      return { x, z, speed };
    };
    const change = (to: Mode) => {
      mode = to;
      clock = 0;
    };
    clock += dt;

    if (mode === "run") {
      const [x, z] = on(i + dir * (17 + 5 * Math.sin(time * 0.7) + d.v * 1.1));
      drift(dt, [x, lerp(3, 2.5, smooth(next - 0.9, next, clock)), z + 0.3], 26);
      if (clock > next) {
        const what = random();
        clock = 0;
        next = 3 + random() * 3.5;
        if (what < 0.5) d.jump(0.75, 3.7);
        else if (what < 0.76) {
          mode = "back";
          dir *= -1;
          return { aim: along(6.9), sit: false, bow: false };
        } else {
          mode = "stop";
          hold = 2.6 + random();
        }
      }
      return { aim: along(6.9 + Math.sin(time * 0.5) * 0.9), sit: false, bow: false };
    }
    if (mode === "back") {
      // The light goes over its head and off the other way. It has to stop, turn and come after it.
      const [x, z] = on(i + dir * 24);
      drift(dt, [x, 3.9, z], 16);
      if (clock > 1.5) change("run");
      return { aim: along(7.6), sit: false, bow: false };
    }
    if (mode === "stop" || mode === "rest") {
      const [x, z] = on(i + dir * 9);
      if (mode === "stop") drift(dt, [x, 3.5 + Math.sin(time) * 0.5, z - 0.4], 7);
      else drift(dt, [d.x + 1 + 2.4 * Math.cos(time * 1.2), 3.6, d.z - 0.5 + Math.sin(time * 1.2)], 8);
      hold -= dt;
      const sit = mode === "rest" || hold < 1.9;
      if (hold < 0) change("run");
      return { aim: here, sit, bow: false };
    }

    // Someone sent the light somewhere: there by the way round, then straight at it, and up.
    sent -= dt;
    drift(dt, [sentTo[0], sentTo[1] + (startled < 0.7 ? 1.5 : 0), sentTo[2]], 15);
    const k = nearest(sentTo[0], sentTo[2]);
    const steps = between(i, k);
    const free = pool(sentTo[0], sentTo[2]) > 1.1 && roomAt(sentTo[0], sentTo[2]) > 0.3;
    const [x, z] = free ? [sentTo[0], sentTo[2]] : on(k);
    const far = Math.hypot(x - d.x, z - d.z);
    let [aim, bow] = [here, false];
    if (Math.abs(steps) > 14 && far > 3) {
      dir = Math.sign(steps);
      aim = along(Math.min(10.4, 5 + Math.abs(steps) * 0.12));
    } else if (far > 1.5 && !leaps) aim = { x, z, speed: 8, stop: true };
    else if (!d.jumping) {
      hold += dt;
      const off = Math.atan2(Math.sin(face - d.yaw), Math.cos(face - d.yaw));
      if (hold < 0.62) bow = true;
      else if (Math.abs(off) < 0.7) {
        const land = pool(d.x + Math.cos(d.yaw) * 1.5, d.z + Math.sin(d.yaw) * 1.5) > 0.7;
        d.jump(1 + random() * 0.35, land ? 0.9 : 0.12);
        startled = -0.25;
        hold = -0.25 - random() * 0.4;
        leaps++;
      }
    }
    if (sent <= 0 && !d.air) {
      change("run");
      next = 3;
      hold = 0;
      const [p, q] = [on(i + 12), on(i - 12)];
      dir = Math.cos(d.yaw) * (p[0] - q[0]) + Math.sin(d.yaw) * (p[1] - q[1]) > 0 ? 1 : -1;
    }
    return { aim, sit: false, bow };
  };

  return {
    arrive() {
      met = true;
    },
    tap(x, z) {
      met = true;
      sentTo = [clamp(x, -27, 27), 2.9, clamp(z, -8.5, 8.2)];
      sent = SENT;
      leaps = hold = 0;
      mode = "sent";
      sing(19);
    },
    step(dt, stage) {
      time += dt;
      startled += dt;
      const d = (dog ??= place(stage));
      d.size = unit(stage) / stage.lie.px;
      if (!met || dt <= 0) return;
      const { aim, sit, bow } = play(d, dt);
      d.sit = ease(d.sit, sit && d.v < 0.4 ? 1 : 0, dt, sit ? 7 : 12);
      if (d.sit < 0.01) d.sit = 0;
      d.bow = ease(d.bow, bow ? 1 : 0, dt, 12);
      d.step(dt, aim, fly.at);
      const { w, nx, nz } = outOf(d.x, d.z);
      if (w < DRY) {
        const back = Math.min(DRY - w, 4 * dt);
        d.x += nx * back;
        d.z += nz * back;
      }

      for (const { what, x, z } of d.news) {
        if (what === "paw") prints.push({ x, z, t: 0 });
        if (what === "paw" && d.v > 6.4 && random() < 0.5) puff(x, z, 1, 0.8);
        if (what === "skid" && random() < 0.25) puff(x, z, 1, 1.1);
        if (what === "land") puff(x, z, 7, 1);
      }
      for (const p of prints) p.t += dt;
      prints = prints.filter((p) => p.t < PRINTS);
      for (const g of dust) {
        g.t += dt;
        g.x += g.vx * dt;
        g.y = Math.max(0, g.y + g.vy * dt);
        g.z += g.vz * dt;
        g.vx *= 1 - 3 * dt;
        g.vy -= 5 * dt;
      }
      dust = dust.filter((g) => g.t < g.long);
    },
    still(stage) {
      place(stage);
      met = false;
      prints = [];
      dust = [];
    },
    awake: () => true,
    // The dog, its shadow and its reflection are all drawn over the land.
    stirs: () => false,
    moving: () => ({}),
    draw(c, stage) {
      const { lie, light, phone } = stage;
      const { sand, pal } = light;
      const ink = css(sand.ink);
      const seen = (p: Spot) => onSheet(lie, p);
      const [cx, cy] = seen(CAT);
      const flick = Math.sin(time * 5) * Math.max(0, Math.sin(time * 0.7)) ** 6;
      cat(c, cx, cy, 9.5 * (phone ? 1.13 : 1.48), ink, { face: -1, flick });
      if (!dog) return;

      c.fillStyle = css(sand.deep);
      for (const { x, z, t } of prints) {
        if (pool(x, z) < 0.3) continue;
        const [px, py] = seen([x, 0, z]);
        c.globalAlpha = 0.42 * (1 - t / PRINTS);
        c.beginPath();
        c.ellipse(px, py, phone ? 0.84 : 1.05, phone ? 0.48 : 0.6, 0, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;

      const u = unit(stage);
      const body = dog.body();
      shadow(c, stage, body.bones, u);
      reflection(c, stage, () => {
        const wavy = ([x, y, z]: Spot): [number, number] => {
          const [px, py] = seen([x, -y, z]);
          return [px + Math.sin(py * 1.1 + time * 3) * 0.7, py];
        };
        drawDog(c, body, wavy, u, ink, pal.accent);
      });
      c.fillStyle = css(sand.cream);
      for (const { x, y, z, t, long } of dust) {
        const [px, py] = seen([x, y, z]);
        c.globalAlpha = 0.6 * (1 - t / long);
        c.beginPath();
        c.arc(px, py, 0.6 + t * 1.8, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      drawDog(c, body, seen, u, ink, pal.accent);
      if (!met) return;
      const [at, below] = [seen(fly.at), seen([fly.at[0], 0, fly.at[2]])];
      if (pal.chalk) firefly(c, at, below, phone ? 1.6 : 2, time);
      else butterfly(c, at, below, light, { time, size: phone ? 0.8 : 1, lean: clamp(fly.v[0] * 0.05, -0.5, 0.5) });
    },
  };
}

// ---- drawing it ------------------------------------------------------------------------------------------

type Point = readonly [number, number];

function water(c: Ctx, { lie }: Stage) {
  bank().water.forEach(([x, z], i) => {
    const [px, py] = onSheet(lie, [x, 0, z]);
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  });
  c.closePath();
}

/** The same dog, laid along the ground by the light, but not over the water. */
function shadow(c: Ctx, stage: Stage, bones: Parameters<typeof silhouette>[1], u: number) {
  const { W, H, lie, light } = stage;
  const [lx, ly, lz] = light.sky.L;
  const long = Math.min(1, 1.7 / Math.hypot(lx / ly, lz / ly));
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  water(c, stage);
  c.clip("evenodd");
  c.globalAlpha = 0.5;
  c.fillStyle = css(light.sand.deep);
  const thin = bones.map(([a, wa, b, wb]) => [a, wa * 0.72, b, wb * 0.72] as const);
  silhouette(c, thin, ([x, y, z]) => onSheet(lie, [x - (lx / ly) * y * long, 0, z - (lz / ly) * y * long]), u);
  c.restore();
}

function reflection(c: Ctx, stage: Stage, draw: () => void) {
  c.save();
  c.beginPath();
  water(c, stage);
  c.clip();
  c.globalAlpha = 0.4;
  draw();
  c.restore();
}

function firefly(c: Ctx, [x, y]: Point, [gx, gy]: Point, r: number, time: number) {
  const wide = 40;
  c.save();
  c.globalCompositeOperation = "lighter";
  // What it lights on the ground, and the air around it.
  const pale = c.createRadialGradient(0, 0, 0, 0, 0, wide);
  pale.addColorStop(0, "rgba(255,190,110,.4)");
  pale.addColorStop(1, "rgba(255,170,90,0)");
  c.save();
  c.translate(gx, gy);
  c.scale(1, 0.4);
  c.fillStyle = pale;
  c.fillRect(-wide, -wide, 2 * wide, 2 * wide);
  c.restore();
  const near = 15 + Math.sin(time * 9) * 1.5;
  const halo = c.createRadialGradient(x, y, 0, x, y, near);
  halo.addColorStop(0, "rgba(255,214,150,.75)");
  halo.addColorStop(0.3, "rgba(255,190,110,.22)");
  halo.addColorStop(1, "rgba(255,170,90,0)");
  c.fillStyle = halo;
  c.fillRect(x - near, y - near, 2 * near, 2 * near);
  c.restore();
  c.fillStyle = "#fff3d8";
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

type Flight = { time: number; size: number; lean: number };
function butterfly(c: Ctx, [x, y]: Point, [gx, gy]: Point, { sand, pal }: Light, { time, size, lean }: Flight) {
  c.fillStyle = css(sand.deep, 0.35);
  c.beginPath();
  c.ellipse(gx, gy, 2.6 * size, size, 0, 0, TAU);
  c.fill();
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.scale(size, size);
  c.fillStyle = pal.accent;
  const open = 0.25 + 0.75 * Math.abs(Math.sin(time * 15));
  for (const side of [-open, open]) {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(side * 2, -6.5, side * 7.5, -6.5, side * 6.4, -1.8);
    c.quadraticCurveTo(side * 5, 0.4, side * 4.6, 1.6);
    c.quadraticCurveTo(side * 3, 4.4, 0, 1.2);
    c.fill();
  }
  c.restore();
}
