// The end of the walk: they come across the last dunes as far as the word standing there, and stay.
import { onHour } from "./clock";
import { calm, companion, PATIENCE, settle, shadowOf } from "./companion";
import { base, height } from "./dunes";
import { clamp } from "./math";
import { css } from "./pastel";
import { isHere, join, part, spanOf, visit, type Guest } from "./presence";
import { lightNow } from "./sheet";
import { open2d } from "./stills";
import { closeView, PHONE } from "./views";
import { EASY, follow, STRIDE } from "./way";

/** Footsteps are gone after this long, in seconds. */
const FADED = 16;
/** They are a little nearer to the reader here than in the margin. */
const NEAR = 1.2;

export class Arrival {
  private guest: Guest;
  private light = lightNow();
  private x = 0;
  private speed = 0;
  /** How far they have walked, in px, and how long they have stood, in seconds. */
  private gone = 0;
  private stood = 0;
  private rest = 0;
  private on = false;
  private prints: { x: number; k: number; at: number }[] = [];
  private frame = 0;
  private last = 0;
  private seen = false;
  private size = "";
  private view!: ReturnType<typeof closeView>;
  private off: () => void;
  private watch: IntersectionObserver;
  private sized: ResizeObserver;

  constructor(private sheet: HTMLCanvasElement) {
    this.guest = join("close", spanOf(sheet));
    this.off = onHour(() => {
      this.light = lightNow();
      this.run();
    });
    this.watch = new IntersectionObserver((entries) => {
      this.seen = entries[entries.length - 1].isIntersecting;
      this.run();
    });
    this.sized = new ResizeObserver(this.run);
    this.watch.observe(sheet);
    this.sized.observe(sheet);
    document.addEventListener("visibilitychange", this.run);
  }

  leave() {
    this.off();
    this.watch.disconnect();
    this.sized.disconnect();
    document.removeEventListener("visibilitychange", this.run);
    cancelAnimationFrame(this.frame);
    part(this.guest);
  }

  private run = () => {
    if (this.frame || !this.seen || document.visibilityState !== "visible") return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  };

  private step = (now: number) => {
    this.frame = 0;
    const { clientWidth: W, clientHeight: H } = this.sheet;
    if (!this.seen || !W || document.visibilityState !== "visible") return;
    if (this.size !== `${W} ${H}`) [this.size, this.view] = [`${W} ${H}`, closeView(W, H)];
    const dt = Math.min(0.06, Math.max(0, now - this.last) / 1000);
    this.last = now;
    // Without motion they are simply there.
    if (calm()) {
      Object.assign(this, { on: true, x: this.goal(), speed: 0, rest: 0 });
      this.guest.shown = 1;
    } else {
      visit(now);
      this.move(dt, now / 1000);
      this.frame = requestAnimationFrame(this.step);
    }
    this.draw(now / 1000);
  };

  /** Beside the word, and far enough from it for the shadow to lie on the sand. */
  private goal() {
    const { turn, long } = shadowOf(this.light);
    const { eye, words } = this.view;
    return words[0].sx - (eye.W < PHONE ? 16 : 22) - Math.max(0, Math.cos(turn)) * long * NEAR;
  }

  /** The height of the ground at a place on the sheet, a little further off than the word, on the firm sand. */
  private ground(x: number) {
    const { eye, field } = this.view;
    const z = eye.W < PHONE ? 60 : 70;
    const X = ((x - eye.W / 2) * z) / eye.F;
    return eye.horizon + (eye.F * (eye.up - height(field, X, z) - base(X, z, 0))) / z;
  }

  private move(dt: number, time: number) {
    if (this.guest.shown === 0) this.on = false;
    const to = this.goal();
    if (!this.on) {
      if (!isHere(this.guest)) return;
      const from = Math.max(10, to - (this.view.eye.W < PHONE ? 90 : 170));
      Object.assign(this, { on: true, x: from, speed: 0, stood: 0, rest: 0, prints: [] });
    }
    const left = to - this.x;
    const goes = Math.abs(left) > (this.speed ? 1.5 : STRIDE) && this.rest < 0.12;
    this.speed = follow(this.speed, goes ? left : 0, dt);
    this.x += this.speed * dt;
    const before = Math.floor(this.gone / STRIDE);
    this.gone += Math.abs(this.speed) * dt;
    const k = Math.floor(this.gone / STRIDE);
    if (k !== before) this.prints = [...this.prints.slice(-40), { x: this.x, k, at: time }];
    this.stood = this.speed || Math.abs(left) > STRIDE ? 0 : this.stood + dt;
    this.rest = settle(this.rest, this.stood > PATIENCE, dt);
  }

  private draw(time: number) {
    const c = open2d(this.sheet);
    const { shown } = this.guest;
    if (!shown || !this.on) return;
    c.fillStyle = css(this.light.sand.deep);
    for (const { x, k, at } of this.prints) {
      c.globalAlpha = shown * 0.6 * clamp(1 - (time - at) / FADED);
      c.beginPath();
      c.ellipse(x, this.ground(x) + (k % 2 ? 1 : -1), 1.7, 0.8, 0, 0, 7);
      c.fill();
    }
    c.translate(this.x, this.ground(this.x));
    c.scale(NEAR, NEAR);
    const moving = clamp(Math.abs(this.speed) / EASY);
    companion(c, this.light, { steps: this.gone / STRIDE, moving, rest: this.rest, shown, onSand: true });
  }
}
