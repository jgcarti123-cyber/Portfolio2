// The way from one place to the next runs down the margin as faint footsteps. Someone walks it beside whatever is being
// read: on as the page is scrolled down, back as it is scrolled up, never faster than a walk. When the reader gets too
// far ahead they turn up again at the edge of the window.
import { onHour } from "./clock";
import { calm, companion, PATIENCE, settle } from "./companion";
import { clamp } from "./math";
import { css } from "./pastel";
import type { Ctx } from "./pencil";
import { lieOf } from "./places";
import { attention, isHere, join, part, visit, type Guest } from "./presence";
import { lightNow } from "./sheet";
import { open2d } from "./stills";
import { PHONE } from "./views";
import { EASY, ENTRIES, EXITS, follow, onSheet, STRIDE, trail, type PlaceName, type Spot } from "./way";

type Point = [number, number];
/** A stretch of the way: a place for every px of it, the part that lies in the margin, and which steps were trodden. */
type Run = { way: Point[]; angles: number[]; from: number; to: number; trodden: Set<number>; guest: Guest };

/** The box they are drawn in, with room for the longest shadow, and where in it they stand. */
const BOX = 124;
const FEET = [62, 64];
/** How far they walk from the edge of the page, and of a phone. */
const MARGIN = 16;
const NARROW = 9;
/** How far from the top and the bottom of the window they can still be seen well, in px. */
const TOP = 30;
const FOOT = 12;

export class MarginWalk {
  private runs: Run[] = [];
  private on: Run | null = null;
  private narrow = false;
  /** How far along the run they are, in px, and how fast they go. */
  private at = 0;
  private speed = 0;
  private rest = 0;
  /** How clearly they can be seen while they catch up. */
  private veil = 1;
  /** Seconds since the reader last did anything. */
  private quiet = 0;
  private down = true;
  private scrolled = 0;
  private frame = 0;
  private last = 0;
  private off: () => void;

  constructor(
    /** The steps, over the whole section, and a small sheet that goes where the walker goes. */
    private steps: HTMLCanvasElement,
    private life: HTMLCanvasElement,
  ) {
    this.off = onHour(this.run);
    this.scrolled = window.scrollY;
    window.addEventListener("scroll", this.onScroll, { passive: true });
    document.addEventListener("visibilitychange", this.run);
  }

  leave() {
    this.off();
    window.removeEventListener("scroll", this.onScroll);
    document.removeEventListener("visibilitychange", this.run);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.runs.forEach((r) => part(r.guest));
    this.runs = [];
  }

  private onScroll = () => {
    if (Math.abs(window.scrollY - this.scrolled) < 1) return;
    this.down = window.scrollY > this.scrolled;
    this.scrolled = window.scrollY;
    this.quiet = 0;
    this.run();
  };

  /** Works out where the way runs, and draws its steps. */
  lay() {
    const cv = this.steps;
    const { clientWidth: W, clientHeight: H } = cv;
    const { left, top } = cv.getBoundingClientRect();
    this.narrow = W < PHONE;
    const margin = this.narrow ? NARROW : MARGIN;
    const spot = (name: PlaceName, at: Spot, leaving = false): Point | null => {
      const box = cv.parentElement?.querySelector(`[data-place="${name}"]`)?.getBoundingClientRect();
      if (!box) return null;
      // Where words stand beside a place, the way goes on in the margin on their far side.
      if (leaving && box.width < W - 1) return [W - margin, box.top - top + box.height * 0.8];
      const [x, y] = onSheet(lieOf(name, box.width), at);
      return [clamp(x + box.left - left, 0, W), y + box.top - top];
    };
    const ends: [Point | null, Point | null, number][] = [
      [spot("dial", EXITS.dial, true), spot("oasis", ENTRIES.oasis), W - margin],
      [spot("oasis", EXITS.oasis), spot("market", ENTRIES.market), margin],
      // After the last project it goes on down to the dunes of the year.
      [spot("market", EXITS.market, true), [W - margin, H], W - margin],
    ];
    const before = this.runs;
    before.forEach((r) => part(r.guest));
    this.runs = ends.flatMap(([a, b, x], i) => {
      if (!a || !b) return [];
      const fine = trail(a, b, x, 1);
      // Where it bends into a picture there are only steps; the pictures are left alone.
      const inMargin = fine.map(({ angle }) => Math.abs(Math.cos(angle)) < 0.35);
      const way = fine.map((s) => s.at);
      const run: Run = {
        way,
        angles: fine.map((s) => s.angle),
        from: inMargin.indexOf(true),
        to: inMargin.lastIndexOf(true),
        trodden: before[i]?.trodden ?? new Set(),
        guest: null!,
      };
      run.guest = join(`way ${i}`, () => {
        const { top } = this.steps.getBoundingClientRect();
        return [top + way[run.from][1], top + way[run.to][1]];
      });
      run.guest.shown = before[i]?.guest.shown ?? 0;
      if (this.on === before[i]) this.on = run;
      return [run];
    });
    if (!this.runs.includes(this.on!)) this.on = null;
    if (this.on) this.at = clamp(this.at, this.on.from, this.on.to);

    const c = open2d(cv);
    c.fillStyle = css(lightNow().sand.ink);
    for (const run of this.runs) for (let k = 0; k * STRIDE < run.way.length; k++) this.step(c, run, k);
    this.run();
  }

  /** One step of the way. Where they have walked it is pressed deeper. */
  private step(c: Ctx, { way, angles, trodden }: Run, k: number) {
    const i = k * STRIDE;
    const deep = trodden.has(k);
    const foot = k % 2 ? 1.9 : -1.9;
    c.save();
    // It starts and ends in the sand, where the wind has been at it.
    c.globalAlpha = (deep ? 0.44 : 0.22) * clamp(Math.min(i + STRIDE, way.length - i) / 90);
    c.translate(way[i][0] - Math.sin(angles[i]) * foot, way[i][1] + Math.cos(angles[i]) * foot);
    c.rotate(angles[i]);
    c.beginPath();
    c.ellipse(0, 0, deep ? 1.8 : 1.3, deep ? 1 : 0.7, 0, 0, 7);
    c.fill();
    c.restore();
  }

  private run = () => {
    if (this.frame || !this.runs.length || calm() || document.visibilityState !== "visible") return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.draw);
  };

  private draw = (now: number) => {
    this.frame = 0;
    const dt = Math.min(0.06, Math.max(0, now - this.last) / 1000);
    this.last = now;
    visit(now);
    const { top, bottom } = this.steps.getBoundingClientRect();
    const here = this.runs.find((r) => isHere(r.guest));
    if (here && here !== this.on && (!this.on || this.on.guest.shown === 0)) this.begin(here, top);
    const shown = this.on?.guest.shown ?? 0;
    this.life.style.visibility = shown ? "visible" : "hidden";
    if (this.on && shown) this.walk(this.on, dt, top);
    if (bottom > -80 && top < window.innerHeight + 80) this.frame = requestAnimationFrame(this.draw);
  };

  /** How far along a run is nearest to a height in the window, without leaving the margin. */
  private along({ way, from, to }: Run, y: number) {
    let [lo, hi] = [from, to];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (way[mid][1] < y) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  /** They come into a stretch a few steps short of where they are going, from the side the reader came from. */
  private begin(run: Run, top: number) {
    this.on = run;
    this.at = clamp(this.along(run, attention() - top) + (this.down ? -6 : 6) * STRIDE, run.from, run.to);
    Object.assign(this, { speed: 0, veil: 1, rest: 0 });
  }

  private walk(run: Run, dt: number, top: number) {
    const { way, from, to } = run;
    const [first, last] = [this.along(run, TOP - top), this.along(run, window.innerHeight - FOOT - top)];
    // Out of sight, or nearly: they catch up unseen.
    const lost = this.at < first - 4 || this.at > last + 4;
    this.veil = clamp(this.veil + (lost ? -dt : dt) / 0.26);
    if (lost && this.veil === 0) {
      this.at = this.at < first ? Math.min(to, first + STRIDE) : Math.max(from, last - STRIDE);
      this.speed = 0;
    }

    const left = this.along(run, attention() - top) - this.at;
    // They finish the step they are on, and get up before they go anywhere.
    const goes = Math.abs(left) > (this.speed ? 2 : STRIDE * 2);
    const before = Math.floor(this.at / STRIDE);
    this.speed = follow(this.speed, goes && this.rest < 0.12 ? left : 0, dt);
    this.at = clamp(this.at + this.speed * dt, from, to);
    const after = Math.floor(this.at / STRIDE);
    const k = Math.max(before, after);
    if (after !== before && !run.trodden.has(k) && this.veil > 0.5) {
      run.trodden.add(k);
      const c = this.steps.getContext("2d")!;
      c.fillStyle = css(lightNow().sand.ink);
      this.step(c, run, k);
    }
    this.quiet += dt;
    this.rest = settle(this.rest, !goes && !this.speed && this.quiet > PATIENCE, dt);

    const i = Math.min(way.length - 2, Math.floor(this.at));
    const [x, y] = [0, 1].map((j) => way[i][j] + (way[i + 1][j] - way[i][j]) * (this.at - i));
    const [bx, by] = [Math.floor(x) - FEET[0], Math.floor(y) - FEET[1]];
    this.life.style.transform = `translate(${bx}px, ${by}px)`;
    const c = open2d(this.life);
    c.translate(x - bx, y - by);
    companion(c, lightNow(), {
      steps: this.at / STRIDE,
      moving: clamp(Math.abs(this.speed) / EASY),
      rest: this.rest,
      shown: run.guest.shown * this.veil,
      narrow: this.narrow,
    });
  }
}

export const LIFE = { width: BOX, height: BOX };
