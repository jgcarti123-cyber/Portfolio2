// Someone comes over the last dune as far as the word that stands at its foot, and stays. They are hardly there, no
// more than a dab of ink with a long shadow. How big they look, and how the shadow lies, follow from the ground they
// walk on.
import { calm } from "./calm";
import { base, height, project, type Spot } from "./dunes";
import { css, LIGHT } from "./light";
import { clamp, lerp, TAU } from "./math";
import type { Ctx } from "./pencil";
import type { View } from "./sand";
import { open2d } from "./stills";

type Point = readonly [x: number, y: number];

/** How tall they are and how long their shadow is, in metres. */
const TALL = 2.5;
const SHADOW = 7.5;
/** How far a step takes them, as a share of their height, and how many they take in a second. */
const STEP = 0.52;
const PACE = 3;
/** Footsteps are gone after this long, in seconds. */
const FADED = 14;
/** How much of the drawing has to be in the window before they set out. */
const ENOUGH = 0.45;

/** A place on the way: on the ground, on the sheet, and how far along it is, in px. */
type Place = {
  x: number;
  z: number;
  at: Point;
  far: number;
  /** How tall they look here. */ size: number;
  seen: number;
};

/** The outline of the shadow: how far along it, and half its width there in metres. Legs, a cloak, a neck, a head. */
const OUTLINE = [
  ...([
    [0, 0.16],
    [0.2, 0.26],
    [0.42, 0.36],
    [0.62, 0.34],
    [0.78, 0.22],
  ] as const),
  ...([
    [0.84, 0.1],
    [0.88, 0.2],
    [0.94, 0.24],
    [0.99, 0.12],
    [1, 0],
  ] as const),
];

export class Walker {
  private view: View | null = null;
  private way: Place[] = [];
  /** How far they have come, in px, how fast they go, and how many steps they have taken. */
  private gone = 0;
  private speed = 0;
  private steps = 0;
  private shown = 0;
  private prints: { far: number; left: boolean; at: number }[] = [];
  private seen = false;
  private frame = 0;
  private last = 0;
  private watch: IntersectionObserver;

  constructor(private sheet: HTMLCanvasElement) {
    this.watch = new IntersectionObserver(
      (entries) => {
        const { intersectionRatio: part } = entries[entries.length - 1];
        // They set out anew whenever the reader comes back.
        if (!part) Object.assign(this, { gone: 0, speed: 0, steps: 0, shown: 0, prints: [] });
        this.seen = part >= ENOUGH || (this.seen && part > 0);
        this.run();
      },
      { threshold: [0, ENOUGH] },
    );
    this.watch.observe(sheet);
    document.addEventListener("visibilitychange", this.run);
  }

  leave() {
    this.watch.disconnect();
    document.removeEventListener("visibilitychange", this.run);
    cancelAnimationFrame(this.frame);
    this.view = null;
  }

  /** Works out every place on the way over this land, and on to a point on the sheet beside the word. */
  lay(view: View, over: [x: number, z: number][], [gx, gy]: Point) {
    this.view = view;
    const { eye } = view;
    const right = (z: number) => ((gx - eye.W / 2) * z) / eye.F;
    // The nearest ground that lies at that point.
    let near = 48;
    while (near < 300 && project(eye, this.on(right(near), near))[1] > gy) near += 0.5;
    const spots = [...over, [right(near), near]];

    const before = this.long;
    this.way = [];
    for (let i = 0; i < spots.length - 1; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map((k) => spots[clamp(i + k, 0, spots.length - 1)]);
      for (let k = 0; k < 40; k++) {
        const t = k / 40;
        const [x, z] = [0, 1].map(
          (j) =>
            b[j] +
            0.5 *
              t *
              (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j]))),
        );
        const spot = this.on(x, z);
        const at = project(eye, spot);
        const last = this.way.at(-1);
        const far = last ? last.far + Math.hypot(at[0] - last.at[0], at[1] - last.at[1]) : 0;
        this.way.push({ x, z, at, far, size: (eye.F * TALL) / z, seen: this.open(spot) ? 1 : 0 });
      }
    }
    // On a sheet of another size they are as far along as they were.
    this.gone *= before ? this.long / before : 1;
    this.prints = [];
    this.run();
  }

  private get long() {
    return this.way.at(-1)?.far ?? 0;
  }

  /** The ground at a place. */
  private on(x: number, z: number): Spot {
    const { look, field } = this.view!;
    return [x, height(look, field, x, z) + base(x, z, 0), z];
  }

  /** Whether no dune in front of a place hides whoever stands there. */
  private open([x, y, z]: Spot) {
    const { up } = this.view!.eye;
    for (let q = 50; q < z - 3; q += 2.5) if (up - ((up - y - 1) / z) * q < this.on((x / z) * q, q)[1]) return false;
    return true;
  }

  /** Where they are when they have come this far. */
  private place(far: number): Omit<Place, "far"> {
    const i = this.way.findIndex((p) => p.far >= far);
    const b = this.way.at(i)!;
    const a = this.way[Math.max(0, i - 1)];
    const t = i > 0 && b.far > a.far ? (far - a.far) / (b.far - a.far) : 1;
    const mix = (key: "x" | "z" | "size" | "seen") => lerp(a[key], b[key], t);
    return {
      ...{ x: mix("x"), z: mix("z"), size: mix("size"), seen: mix("seen") },
      at: [lerp(a.at[0], b.at[0], t), lerp(a.at[1], b.at[1], t)],
    };
  }

  private run = () => {
    if (this.frame || !this.view || !this.seen || document.visibilityState !== "visible") return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  };

  private step = (now: number) => {
    this.frame = 0;
    if (!this.view || !this.seen || !this.sheet.clientWidth || document.visibilityState !== "visible") return;
    const dt = Math.min(60, Math.max(0, now - this.last)) / 1000;
    this.last = now;
    if (calm()) {
      // Without motion they are simply there.
      Object.assign(this, { gone: this.long, speed: 0, shown: 1, prints: [] });
    } else {
      this.move(dt, now / 1000);
      if (this.gone < this.long || this.shown < 1 || this.prints.length) this.frame = requestAnimationFrame(this.step);
    }
    this.draw(now / 1000);
  };

  private move(dt: number, time: number) {
    const { size } = this.place(this.gone);
    const left = this.long - this.gone;
    // They slow down over the last few steps.
    const want = left < 0.5 ? 0 : Math.min(size * STEP * PACE, 3 + left * 1.4);
    this.speed += clamp(want - this.speed, -40 * dt, 16 * dt);
    this.gone = left < 0.5 ? this.long : Math.min(this.long, this.gone + this.speed * dt);
    const before = Math.floor(this.steps);
    this.steps += (this.speed * dt) / (size * STEP);
    this.prints = this.prints.filter((p) => time - p.at < FADED);
    if (Math.floor(this.steps) !== before) this.prints.push({ far: this.gone, left: before % 2 === 0, at: time });
    this.shown = Math.min(1, this.shown + dt / 1.2);
  }

  private draw(time: number) {
    const c = open2d(this.sheet);
    c.fillStyle = css(LIGHT.sand.deep);
    for (const { far, left, at } of this.prints) {
      const p = this.place(far);
      c.globalAlpha = 0.62 * clamp(1 - (time - at) / FADED) * p.seen;
      c.beginPath();
      c.ellipse(p.at[0], p.at[1] + (left ? 0.055 : -0.055) * p.size, 0.09 * p.size, 0.045 * p.size, 0, 0, TAU);
      c.fill();
    }
    const p = this.place(this.gone);
    c.globalAlpha = this.shown * p.seen;
    if (!c.globalAlpha) return;
    const moving = clamp(this.speed / (p.size * STEP * PACE));
    this.shadow(c, p);
    figure(c, p.at, p.size, moving, this.steps * Math.PI);
  }

  /** It lies on the ground, wherever that goes, away from the sun of this land. */
  private shadow(c: Ctx, { x, z, size }: { x: number; z: number; size: number }) {
    const { look, eye } = this.view!;
    const [sx, , sz] = look.sun;
    const reach = SHADOW / Math.hypot(sx, sz);
    const at = (far: number, wide: number): Point => {
      const [px, py] = project(eye, this.on(x - sx * far * reach, z - sz * far * reach));
      return [px, py + (wide * size) / TALL];
    };
    const fade = c.createLinearGradient(...at(0, 0), ...at(1, 0));
    fade.addColorStop(0, css(LIGHT.sand.deep, 0.62));
    fade.addColorStop(1, css(LIGHT.sand.deep, 0.14));
    c.fillStyle = fade;
    c.beginPath();
    for (const [far, wide] of OUTLINE) c.lineTo(...at(far, -wide));
    for (const [far, wide] of OUTLINE.toReversed()) c.lineTo(...at(far, wide));
    c.closePath();
    c.fill();
  }
}

/** A long cloak and a head, with their feet at a point on the sheet. */
function figure(c: Ctx, [x, y]: Point, size: number, moving: number, stride: number) {
  const swing = Math.sin(stride) * moving * 0.05;
  c.save();
  c.translate(x, y - Math.abs(Math.cos(stride)) * moving * size * 0.02);
  c.scale(size, size);
  c.rotate(moving * 0.05);
  c.fillStyle = css(LIGHT.sand.ink);
  c.beginPath();
  c.moveTo(-0.05, -0.8);
  c.bezierCurveTo(-0.13, -0.74, -0.14, -0.4, -0.17 - swing, -0.02);
  c.quadraticCurveTo(0, 0.045, 0.17 + swing, -0.02);
  c.bezierCurveTo(0.14, -0.4, 0.13, -0.74, 0.05, -0.8);
  c.closePath();
  c.fill();
  c.beginPath();
  c.arc(0.012, -0.895, 0.105, 0, TAU);
  c.fill();
  c.restore();
}
