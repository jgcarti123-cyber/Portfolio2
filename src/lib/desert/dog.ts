// A dog that really runs. It is a small skeleton with weight: it has to brake and lean to turn, its paws stay where they
// are put down, and in the air it falls. Lengths of its body are in units, 12 to the height it sits at; places are in
// metres, as on the sheet.
import { clamp, ease, lerp, smooth, TAU } from "./math";
import type { Ctx } from "./pencil";
import type { Spot } from "./way";

const { PI, sin, cos, hypot, atan2 } = Math;
const TICK = 1 / 120;
const GRAVITY = 21;
/** How high its hips and shoulders are when it stands, and how far a paw can be from them. */
const HIP = 5.15;
const SHOULDER = 5.3;
const REACH = 6.25;
/** The upper and the lower part of a leg. */
const THIGH = 3.05;
const SHIN = 3.25;

/** Where it means to go and how fast, and which way it looks once it is there. `stop` lets it slow down in time. */
export type Aim = { x: number; z: number; speed: number; face?: number; stop?: boolean };
/** What happened to it: a paw came down or slid, or the whole dog left the ground or came back to it. */
export type News = { what: "paw" | "skid" | "off" | "land"; x: number; z: number };
/** A tapered stroke from one place to another, with half its width at either end. */
export type Bone = readonly [from: Spot, wide: number, to: Spot, wide: number];

type Foot = {
  /** Its hind legs are -1, its front legs 1. */
  end: number;
  side: number;
  x: number;
  y: number;
  z: number;
  /** Where it was picked up and how far through its swing it was then, or how far through it is now, while up. */
  up: { x: number; y: number; z: number; from?: number; t?: number } | null;
};
type Spring = { at: number; v: number };

const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const part = (v: number) => v - Math.floor(v);
const halfway = (a: Spot, b: Spot, t = 0.5): Spot => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function pull(s: Spring, to: number, dt: number, stiff: number, damp: number) {
  s.v += ((to - s.at) * stiff - s.v * damp) * dt;
  s.at += s.v * dt;
}

export class Dog {
  size: number;
  x: number;
  z: number;
  /** Which way it faces. */
  yaw: number;
  y = 0;
  /** How fast it runs. */
  v = 0;
  /** In the air. */
  air = false;
  /** 0 on its feet, 1 sitting; and how far it is down on its elbows to play. Both are set from outside. */
  sit = 0;
  bow = 0;
  news: News[] = [];

  private vx = 0;
  private vy = 0;
  private vz = 0;
  private spin = 0;
  private push = 0;
  /** Where it is in its stride, and how much of a trot and of a gallop that is. */
  private stride = 0;
  private trot = 0;
  private gallop = 0;
  private roll = 0;
  private crouch = 0;
  private leap: { t: number; high: number; far: number } | null = null;
  /** How far its legs give as it lands. */
  private give: Spring = { at: 0, v: 0 };
  private feet: Foot[];
  private tail: { lift: Spring; sway: Spring }[] = [0, 1, 2].map(() => ({
    lift: { at: 0.7, v: 0 },
    sway: { at: 0, v: 0 },
  }));
  private wag = 0;
  private ear: Spring = { at: 0, v: 0 };
  private look = { yaw: 0, pitch: 0 };
  private height: number | null = null;
  private left = 0;

  /** `size` is metres to a unit. */
  constructor(size: number, x: number, z: number, yaw = 0) {
    this.size = size;
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.feet = [
      [-1, 1],
      [-1, -1],
      [1, 1],
      [1, -1],
    ].map(([end, side]) => {
      const [fx, fz] = this.below(end, side);
      return { end, side, x: fx, y: 0, z: fz, up: null };
    });
  }

  /** About to jump, or in the air. */
  get jumping() {
    return this.air || this.leap !== null;
  }

  /** Off the ground, to come up this high and this far away. */
  jump(high: number, far: number) {
    if (!this.jumping) this.leap = { t: 0, high, far };
  }

  step(dt: number, aim: Aim, eye?: Spot) {
    this.news = [];
    this.left += Math.min(dt, 0.1);
    while (this.left >= TICK) {
      this.left -= TICK;
      this.tick(TICK, aim, eye);
    }
  }

  private tell(what: News["what"], x = this.x, z = this.z) {
    this.news.push({ what, x, z });
  }

  /** The ground below where a leg hangs from. */
  private below(end: number, side: number, x = this.x, z = this.z, yaw = this.yaw) {
    const along = (end < 0 ? -3.5 : 3.3) * this.size;
    const across = side * 0.95 * this.size;
    return [x + cos(yaw) * along - sin(yaw) * across, z + sin(yaw) * along + cos(yaw) * across];
  }

  private tick(dt: number, aim: Aim, eye?: Spot) {
    this.go(dt, aim);
    this.fly(dt);
    pull(this.give, 0, dt, 190, 17);
    this.give.at = Math.max(-2, this.give.at);
    this.roll = ease(this.roll, this.air ? 0 : clamp((this.v * this.spin) / GRAVITY, -0.6, 0.6) * 0.62, dt, 9);
    this.pace(dt);
    this.follow(dt, eye);
  }

  /** Steers and picks up speed, as far as its weight allows. */
  private go(dt: number, aim: Aim) {
    const [dx, dz] = [aim.x - this.x, aim.z - this.z];
    const far = hypot(dx, dz);
    const way = aim.speed > 0.05 && far > 0.15 ? atan2(dz, dx) : (aim.face ?? this.yaw);
    const off = wrap(way - this.yaw);
    // The sharper the turn, the slower it has to take it.
    let speed = aim.speed * lerp(1, 0.2, smooth(0.35, 1.5, Math.abs(off)));
    if (aim.stop) speed = Math.min(speed, Math.sqrt(18 * Math.max(0, far - 0.2)));
    if (this.leap) speed = this.v;
    else if (this.sit > 0.3) speed = 0;

    if (this.air) {
      this.spin = ease(this.spin, clamp(off * 2, -1.5, 1.5), dt, 3);
      this.push = ease(this.push, 0, dt, 6);
    } else {
      const most = Math.min(5.2, 15 / Math.max(this.v, 1.4));
      this.spin += clamp(clamp(off * 7, -most, most) - this.spin, -46 * dt, 46 * dt);
      const push = clamp((speed - this.v) * 7, -17, 10);
      this.push = ease(this.push, push, dt, 14);
      this.v = Math.max(0, this.v + push * dt);
      // When it turns, its weight goes on the old way for a moment.
      const [c, s] = [cos(this.yaw), sin(this.yaw)];
      const drift = (this.vz * c - this.vx * s) * Math.exp(-dt * 11);
      this.vx = c * this.v - s * drift;
      this.vz = s * this.v + c * drift;
    }
    this.yaw += this.spin * dt;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
  }

  /** Crouches, takes off, falls and lands. */
  private fly(dt: number) {
    const { leap } = this;
    this.crouch = ease(this.crouch, leap ? 1 : 0, dt, leap ? 26 : 18);
    if (leap && (leap.t += dt) > 0.13) {
      this.leap = null;
      this.air = true;
      this.vy = Math.sqrt(2 * GRAVITY * leap.high);
      this.v = (leap.far * GRAVITY) / (2 * this.vy);
      this.vx = cos(this.yaw) * this.v;
      this.vz = sin(this.yaw) * this.v;
      for (const f of this.feet) f.up = { x: f.x, y: f.y, z: f.z };
      this.tell("off");
    }
    if (!this.air) return;
    this.vy -= GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y > 0) return;
    this.give.v -= Math.min(9, -this.vy) * 1.9;
    this.y = this.vy = 0;
    this.air = false;
    this.stride = 0.42;
    for (const f of this.feet) f.up = null;
    this.tell("land");
  }

  /** Moves its paws: walk, trot and gallop are the same stride, with the paws coming down in another order. */
  private pace(dt: number) {
    const v = Math.max(this.v, Math.abs(this.spin) * 0.42);
    const T = (this.trot = ease(this.trot, smooth(1.3, 2.6, v), dt, 7));
    const G = (this.gallop = ease(this.gallop, smooth(4.6, 6.2, v), dt, 6));
    const beat = lerp(lerp(0.75 + v * 0.5, 1.95, T), 2.15 + Math.max(0, v - 6) * 0.1, G);
    /** The part of a stride a paw is on the ground, and when in it each of them comes down. */
    const held = lerp(lerp(0.66, 0.47, T), 0.31, G);
    const falls = [0, lerp(0.5, 0.11, G), lerp(lerp(0.25, 0.5, T), 0.43, G), lerp(lerp(0.75, 1, T), 0.55, G)];
    const going = v > 0.3;
    if (going && !this.air) this.stride = part(this.stride + beat * dt);

    const { roots } = this.joints();
    const high = lerp(1, 1.7, T);
    this.feet.forEach((f, i) => {
      if (this.air) return this.tuck(f, roots[i], dt);
      if (going) {
        const at = part(this.stride - falls[i]);
        if (at >= held) this.swing(f, at, held, beat, lerp(high, f.end < 0 ? 2.1 : 2.6, G));
        else if (f.up) {
          f.up = null;
          f.y = 0;
          this.tell("paw", f.x, f.z);
        }
      } else this.stand(f, dt);
      this.drag(f, roots[i]);
    });
  }

  /** In the air its legs are drawn up under it, and reach for the ground as it comes down. */
  private tuck(f: Foot, root: Spot, dt: number) {
    const fall = smooth(2.2, -4, this.vy);
    const hind = f.end < 0;
    const along = (hind ? lerp(-4.6, 0.6, fall) : lerp(1.2, 3.1, fall)) * this.size * 0.9;
    const down = (hind ? lerp(4.2, 3.6, fall) : lerp(2.9, 5.5, fall)) * this.size;
    // They keep up with the body, and find their place within it.
    f.x = ease(f.x + this.vx * dt, root[0] + cos(this.yaw) * along, dt, 22);
    f.z = ease(f.z + this.vz * dt, root[2] + sin(this.yaw) * along, dt, 22);
    f.y = Math.max(0, ease(f.y, Math.max(0, root[1] - down), dt, 22));
  }

  /** A paw on its way to where it will come down: as far ahead as the body gets to while it is held there. */
  private swing(f: Foot, at: number, held: number, beat: number, high: number) {
    const t = (at - held) / (1 - held);
    if (f.up?.from === undefined) f.up = { x: f.x, y: 0, z: f.z, from: t };
    const from = f.up.from!;
    const rest = (1 - at) / beat;
    const [x, z] = this.below(
      f.end,
      f.side,
      this.x + this.vx * rest,
      this.z + this.vz * rest,
      this.yaw + this.spin * rest,
    );
    const ahead = (held / beat) * 0.5 * (f.end < 0 ? 0.92 : 1.02);
    const k = clamp((t - from) / Math.max(0.05, 1 - from));
    f.x = lerp(f.up.x, x + this.vx * ahead, smooth(0, 1, k));
    f.z = lerp(f.up.z, z + this.vz * ahead, smooth(0, 1, k));
    f.y = Math.max(0, sin(PI * k)) ** 0.9 * high * this.size;
  }

  /** Standing still, it puts a paw that is out of place back where it belongs, one at a time. */
  private stand(f: Foot, dt: number) {
    const { size, sit } = this;
    const [hx, hz] = this.below(f.end, f.side);
    const seat = sit * (f.end < 0 ? 2.1 : -0.7) * size;
    const [x, z] = [hx + cos(this.yaw) * seat, hz + sin(this.yaw) * seat];
    if (f.up && f.up.t === undefined) f.up = { x: f.x, y: f.y, z: f.z, t: 0 };
    const free = sit > 0.05 || !this.feet.some((g) => g.up);
    if (!f.up && hypot(x - f.x, z - f.z) > 0.5 * size && free) f.up = { x: f.x, y: 0, z: f.z, t: 0 };
    if (!f.up) return;
    const k = Math.min(1, (f.up.t = f.up.t! + dt / 0.2));
    const e = smooth(0, 1, k);
    f.x = lerp(f.up.x, x, e);
    f.z = lerp(f.up.z, z, e);
    f.y = lerp(f.up.y, 0, e) + sin(PI * k) * 0.8 * size * (1 - sit);
    if (k < 1) return;
    f.up = null;
    f.y = 0;
  }

  /** A paw can only be so far away. If the body is further on, it gets dragged through the sand. */
  private drag(f: Foot, root: Spot) {
    const [x, y, z] = [f.x - root[0], f.y - root[1], f.z - root[2]];
    const flat = hypot(x, z);
    const room = Math.sqrt(Math.max(0.01, (REACH * this.size) ** 2 - y * y));
    if (flat <= room) return;
    f.x = root[0] + (x / flat) * room;
    f.z = root[2] + (z / flat) * room;
    if (!f.up && this.push < -7 && this.v > 2) this.tell("skid", f.x, f.z);
  }

  /** Its head, ears and tail come after. */
  private follow(dt: number, eye?: Spot) {
    const { gallop: G } = this;
    const { shoulder, head } = this.joints();
    const h = shoulder[1] / this.size;
    const rise = clamp((h - (this.height ?? h)) / dt, -40, 40);
    this.height = h;
    let [side, up] = [0, 0];
    if (eye) {
      const [x, z] = [eye[0] - head[0], eye[2] - head[2]];
      side = clamp(wrap(atan2(z, x) - this.yaw), -1.25, 1.25);
      up = clamp(atan2(eye[1] - head[1], hypot(x, z)), -0.5, 0.95);
    }
    this.look.yaw = ease(this.look.yaw, side * lerp(1, 0.55, G), dt, 9);
    this.look.pitch = ease(this.look.pitch, up * lerp(1, 0.4, G), dt, 9);

    this.wag += dt * lerp(15, 9, G);
    const glad = (1 - G) * lerp(0.35, 0.75, Math.max(this.bow, this.sit * 0.4));
    this.tail.forEach(({ lift, sway }, i) => {
      const held = lerp(0.75, 0.12, G) + i * 0.16 + this.bow * 0.5 - this.sit * 0.55;
      pull(lift, held - rise * 0.016 * (i + 1), dt, 210 - i * 50, 15);
      const wags = sin(this.wag - i * 0.7) * glad * (1 + i * 0.35);
      pull(sway, wags - this.spin * 0.1 * (i + 1), dt, 260 - i * 50, 17);
    });
    pull(this.ear, clamp(G * 0.62 + this.v * 0.012 - rise * 0.03, -0.35, 1.7), dt, 230, 13);
    this.ear.at = clamp(this.ear.at, -0.5, 2);
  }

  /** Where the parts of its body are, in metres. */
  private joints() {
    const { size, stride, sit, bow, air, spin } = this;
    const G = air ? 0 : this.gallop;
    const T = air ? 0 : this.trot * (1 - G) * clamp(this.v / 2);
    const swing = (at: number) => G * cos(TAU * (stride - at));
    const bounce = 0.22 * T * cos(2 * TAU * (stride - 0.23));
    const give = this.give.at - this.crouch * 1.35;
    const brake = clamp(-this.push / 17);
    const drive = clamp(this.push / 10);
    const tilt = air ? clamp(atan2(this.vy, Math.max(3, this.v)) * 0.8, -0.6, 0.75) : 0;

    let hip = HIP - 0.4 * G - 0.62 * swing(0.19) - bounce + give - brake * 1.15 - drive * 0.25;
    let fore = SHOULDER - 0.4 * G - 0.58 * swing(0.62) - bounce;
    fore += give * (this.crouch > 0.3 ? 0.75 : 1.1) + brake * 0.15 - drive * 0.35 - bow * 2.7;
    hip = lerp(hip, 1.9, sit) - sin(tilt) * 3.6;
    fore = lerp(fore, 6, sit) + sin(tilt) * 3.6;
    const long = lerp(7 + 0.85 * swing(0.39) + (air ? 0.7 : 0), 4.7, sit);

    const at = (along: number, h: number, across: number, yaw = this.yaw): Spot => {
      const side = across - Math.tan(this.roll) * h * 0.55;
      const [c, s] = [cos(yaw), sin(yaw)];
      return [this.x + (c * along - s * side) * size, this.y + h * size, this.z + (s * along + c * side) * size];
    };
    // Its back bends into a turn: the hips still follow the way the shoulders went.
    const back = this.yaw - clamp(spin * 0.1, -0.4, 0.4);
    const rump = at(-long / 2, hip, 0, back);
    const shoulder = at(long / 2, fore, 0);
    const waist = halfway(rump, shoulder);
    waist[1] += (0.25 - 0.55 * swing(0.39) + sit * 0.4) * size;
    const roots = this.feet.map(({ end, side }) =>
      end < 0 ? at(-long / 2 - 0.1, hip, side * 0.8, back) : at(long / 2 - 0.1, fore - 0.2, side * 0.8),
    );

    // Its head stays level while the body works under it.
    const run = Math.max(G, air ? 0.7 : 0);
    const up = lerp(lerp(fore, SHOULDER, 0.55) + lerp(3.7, 2.5, run), 9.8, sit);
    const on = long / 2 + lerp(lerp(2, 3.1, run), 1.1, sit) + bow * 0.7;
    const head = at(on, up - bow * 0.3 - drive * 0.4 + sin(tilt) * 1.2, sin(this.look.yaw) * 0.8);
    const yaw = this.yaw + this.look.yaw;
    const pitch = this.look.pitch - 0.12 + tilt * 0.4;
    /** A place on its head: towards the nose, up, and to the side. */
    const face = (l: number, h: number, side = 0): Spot => {
      const f = l * cos(pitch) - h * sin(pitch);
      return [
        head[0] + (cos(yaw) * f - sin(yaw) * side) * size,
        head[1] + (l * sin(pitch) + h * cos(pitch)) * size,
        head[2] + (sin(yaw) * f + cos(yaw) * side) * size,
      ];
    };
    return { rump, shoulder, waist, roots, head, face, back };
  }

  /** What to draw of it. */
  body(): { bones: Bone[]; collar: [Spot, Spot] } {
    const { size } = this;
    const j = this.joints();
    const up = (p: Spot, h: number): Spot => [p[0], p[1] + h * size, p[2]];
    const chest = up(j.shoulder, 0.55);
    const rump = up(j.rump, 0.35);
    const waist = up(j.waist, 0.72);
    const bones: Bone[] = [
      [rump, 1.5, waist, 1.3],
      [waist, 1.3, chest, 1.8],
      ...this.feet.flatMap((f, i) => this.leg(f, j.roots[i])),
      [chest, 1.55, j.head, 1.15],
      [j.face(-0.2, 0.1), 1.5, j.face(0.7, 0), 1.3],
      [j.face(0.9, -0.3), 0.98, j.face(3, -0.45), 0.62],
    ];
    const droop = -1.95 - this.ear.at * 0.95;
    for (const side of [1, -1]) {
      const middle = j.face(-0.9 + cos(droop) * 1.3, 1.15 + sin(droop) * 1.16, side * 1.55);
      const tip = j.face(-0.5 + cos(droop) * 2.9, 1 + sin(droop) * 2.9, side * 1.65);
      bones.push([j.face(-0.5, 1, side * 1.1), 0.55, middle, 0.85], [middle, 0.85, tip, 0.55]);
    }
    let from: Spot = [rump[0] - cos(j.back) * 1.1 * size, rump[1] + 0.55 * size, rump[2] - sin(j.back) * 1.1 * size];
    this.tail.forEach(({ lift, sway }, i) => {
      const yaw = j.back + PI + sway.at;
      const long = cos(lift.at) * 1.45 * size;
      const h = Math.max(0.3 * size, from[1] + sin(lift.at) * 1.45 * size);
      const to: Spot = [from[0] + cos(yaw) * long, h, from[2] + sin(yaw) * long];
      bones.push([from, 0.62 - i * 0.12, to, 0.5 - i * 0.12]);
      from = to;
    });
    return { bones, collar: [halfway(chest, j.head, 0.56), halfway(chest, j.head, 0.76)] };
  }

  private leg(f: Foot, root: Spot): Bone[] {
    const { size } = this;
    const hind = f.end < 0;
    const [thigh, shin] = [THIGH * size, SHIN * size];
    const to = [f.x - root[0], f.y - root[1], f.z - root[2]];
    const real = Math.max(0.001, hypot(...to));
    const long = clamp(real, 0.05, thigh + shin - 0.001);
    const n = to.map((v) => v / real);
    // The joint in the middle: hocks point back, and a front leg folds forwards when it is off the ground.
    const [c, s] = [cos(this.yaw), sin(this.yaw)];
    const way = hind ? [-c, 0, -s] : [c, 0, s];
    const along = way[0] * n[0] + way[2] * n[2];
    const bend = way.map((v, i) => v - n[i] * along);
    const wide = hypot(...bend) || 1;
    const a = (thigh * thigh - shin * shin + long * long) / (2 * long);
    const out = Math.sqrt(Math.max(0, thigh * thigh - a * a)) * (hind || f.up || this.air ? 1 : 0.5);
    const knee = root.map((v, i) => v + n[i] * a + (bend[i] / wide) * out) as Spot;
    const paw = root.map((v, i) => v + n[i] * long) as Spot;
    const heel: Spot = [paw[0], paw[1] + 0.2 * size, paw[2]];
    const toe: Spot = [paw[0] + c * 0.55 * size, paw[1] + 0.12 * size, paw[2] + s * 0.55 * size];
    return [
      [root, hind ? 1.35 : 1, knee, hind ? 0.66 : 0.62],
      [knee, hind ? 0.62 : 0.6, paw, 0.52],
      [heel, 0.5, toe, 0.42],
    ];
  }
}

type Seen = (p: Spot) => readonly [number, number];

/** Fills all its bones as one shape, so that nothing shows where they overlap. `u` is px to a unit. */
export function silhouette(c: Ctx, bones: Bone[], seen: Seen, u: number) {
  c.beginPath();
  for (const [from, wideFrom, to, wideTo] of bones) {
    const [[ax, ay], [bx, by]] = [seen(from), seen(to)];
    const [ra, rb] = [wideFrom * u, wideTo * u];
    const long = hypot(bx - ax, by - ay);
    if (long <= Math.abs(ra - rb) + 0.01) {
      // Seen from its end, a bone is a dot.
      const [x, y, r] = ra > rb ? [ax, ay, ra] : [bx, by, rb];
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    } else {
      const angle = atan2(by - ay, bx - ax);
      const k = Math.acos(clamp((ra - rb) / long, -1, 1));
      c.moveTo(ax + cos(angle + k) * ra, ay + sin(angle + k) * ra);
      c.arc(ax, ay, ra, angle + k, angle - k + TAU);
      c.arc(bx, by, rb, angle - k, angle + k);
    }
    c.closePath();
  }
  c.fill();
}

export function drawDog(
  c: Ctx,
  { bones, collar }: ReturnType<Dog["body"]>,
  seen: Seen,
  u: number,
  ink: string,
  red: string,
) {
  c.fillStyle = ink;
  silhouette(c, bones, seen, u);
  const [[x, y], [ox, oy]] = [seen(collar[0]), seen(collar[1])];
  const long = hypot(ox - x, oy - y) || 1;
  const [nx, ny] = [(-(oy - y) / long) * 1.28 * u, ((ox - x) / long) * 1.28 * u];
  c.strokeStyle = red;
  c.lineWidth = 0.95 * u;
  c.lineCap = "butt";
  c.beginPath();
  c.moveTo(x - nx, y - ny);
  c.lineTo(x + nx, y + ny);
  c.stroke();
  c.lineCap = "round";
}
