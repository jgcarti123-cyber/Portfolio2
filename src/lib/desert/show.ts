// The desert at the top of the page. It lies still for a few seconds, then the wind comes up and carries the sand
// off into another landscape.
import { calm } from "./calm";
import { EYE, type Eye } from "./dunes";
import { between, fitted, type Land, wander } from "./lands";
import { lerp } from "./math";
import { Sand } from "./sand";
import { screenScale, showPicture } from "./stills";
import { heroView, PHONE } from "./views";

/** How long the dunes lie still, and how long the wind takes to move them. The first wind comes sooner. */
const REST = 4200;
const FIRST = 2200;
const BLOW = 4600;
/** There is always a little sand in the air. */
const BREEZE = 0.1;
/** How far the wind carries the dunes each time, in metres. */
const METRES = 18;
/** How far the ground's own swells drift each time. */
const DRIFT = 0.48;

/** How much closer the dunes come before the rest of the page has covered them. */
const NEAREST = 1.75;

/** How many landscapes' worth of wind there has been since the reader arrived. Kept while they visit other pages. */
let blown = 0;
/** The landscapes on the way, which are different for every reader. */
const way = wander();

export type Shown = {
  /** How far the wind has carried the dunes, or null if they can't be moved here. */
  metres: number | null;
  /** The reader has asked for less motion, so the wind waits until it is sent. */
  calm: boolean;
};

export class DuneShow {
  private sand: Sand | null;
  private eye: Eye = { W: 0, H: 0, F: 1, horizon: 0, up: EYE };
  private edge = 0;
  /** The landscapes, made to fit this sheet. */
  private lands: Land[] = [];
  /**
   * Scrolling brings the dunes closer (see .hero in desert.css). They are drawn finer by as much, a quarter at a time,
   * so they are as sharp from near by.
   */
  private near = 1;

  /** Where the wind started from, while it blows. */
  private from: number | null = null;
  private gone = 0;
  private rest = FIRST;
  private gust = BREEZE;
  private clock = 3;

  /**
   * The land is always drawn in full. A machine that can't keep up while it moves draws it every second or third
   * frame instead. `usual` is how long a frame takes when little is going on: some screens only show 30 a second.
   */
  private every = 1;
  private turn = 0;
  private usual = 16;
  private slow = 0;

  private frame = 0;
  private last = 0;
  private stale = true;
  private seen = true;
  private left = false;
  private watch: IntersectionObserver;
  private sized: ResizeObserver;

  constructor(
    private canvas: HTMLCanvasElement,
    /** Called when there is something new to say about them. */
    private tell: (shown: Shown) => void,
  ) {
    this.sand = Sand.on(canvas);
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.watch = new IntersectionObserver((entries) => {
      this.seen = entries[entries.length - 1].isIntersecting;
      this.come();
      this.run();
    });
    // Where the dunes would be, for they stay a little behind when the page is scrolled over them.
    this.watch.observe(canvas.parentElement!);
    this.sized = new ResizeObserver(() => {
      const { clientWidth: W, clientHeight: H } = canvas;
      if (!W || (W === this.eye.W && H === this.eye.H)) return;
      const view = heroView(W, H);
      [this.eye, this.edge, this.lands] = [view.eye, view.edge, []];
      this.redo();
    });
    this.sized.observe(canvas);
    document.addEventListener("visibilitychange", this.run);
    window.addEventListener("scroll", this.come, { passive: true });
  }

  leave() {
    this.left = true;
    this.watch.disconnect();
    this.sized.disconnect();
    document.removeEventListener("visibilitychange", this.run);
    window.removeEventListener("scroll", this.come);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    cancelAnimationFrame(this.frame);
    // Only once the page has really gone: React may be about to use the same canvas again.
    const { sand } = this;
    setTimeout(() => {
      if (sand && !sand.canvas.isConnected) sand.leave();
    });
  }

  /** Sends the wind now. */
  blow = () => {
    if (!this.sand || this.from !== null) return;
    if (calm()) {
      blown += 1;
      return this.redo();
    }
    this.from = blown;
    this.gone = 0;
    this.run();
  };

  /** The page has been scrolled. */
  private come = () => {
    if (!this.seen) return;
    const { a: scale } = new DOMMatrix(getComputedStyle(this.canvas).transform);
    const near = Math.min(NEAREST, Math.ceil((scale - 0.02) * 4) / 4);
    if (near === this.near) return;
    this.near = near;
    this.redo();
  };

  private onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  };
  private onRestored = () => {
    this.sand = Sand.on(this.canvas);
    this.redo();
  };

  /** Everything is drawn again with the next frame. */
  private redo = () => {
    this.stale = true;
    this.run();
  };

  private run = () => {
    if (this.frame || this.left || !this.eye.W || !this.seen || document.visibilityState !== "visible") return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  };

  private step = (now: number) => {
    this.frame = 0;
    if (this.left || !this.seen || document.visibilityState !== "visible") return;
    const dt = Math.min(60, now - this.last);
    this.last = now;
    this.clock += dt / 1000;
    const moves = this.sand && !calm();

    const metres = Math.round(blown * METRES);
    const blowing = this.from !== null;
    if (this.from !== null) {
      this.pace(dt);
      this.gone = Math.min(1, this.gone + dt / BLOW);
      blown = this.from + this.gone;
      this.gust = lerp(BREEZE, 1, Math.pow(Math.max(0, Math.sin(Math.PI * this.gone)), 0.6));
      if (this.gone === 1) {
        this.from = null;
        this.rest = REST;
        this.gust = BREEZE;
      }
    } else {
      this.usual = lerp(this.usual, dt, 0.08);
      if (moves && (this.rest -= dt) < 0) this.blow();
    }

    const due = blowing && (this.from === null || ++this.turn % this.every === 0);
    if (due || this.stale) {
      this.draw();
      if (this.stale || this.from === null || Math.round(blown * METRES) !== metres) this.report();
      this.stale = false;
    } else {
      this.sand?.show(this.gust, this.clock);
    }
    if (moves) this.frame ||= requestAnimationFrame(this.step);
  };

  /** Watches how long frames take while the sand moves, against how long they usually take here. */
  private pace(dt: number) {
    this.slow = dt > Math.max(24, this.usual * 1.45) ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow < 8 || this.every === 3) return;
    this.every += 1;
    this.slow = 0;
  }

  private land(k: number) {
    return (this.lands[k] ??= fitted(way(k), this.eye));
  }

  private draw() {
    if (this.sand) {
      const k = Math.floor(blown);
      this.sand.lay(
        {
          ...between(this.land(k), this.land(k + 1), blown - k),
          eye: this.eye,
          edge: this.edge,
          drift: blown * DRIFT,
          gust: (this.gust - BREEZE) / (1 - BREEZE),
          clock: this.clock,
        },
        screenScale() * this.near,
      );
      this.sand.show(this.gust, this.clock);
    } else void showPicture(this.canvas, this.eye.W < PHONE ? "dunes-phone" : "dunes");
  }

  private report() {
    this.tell({
      metres: this.sand ? Math.round(blown * METRES) : null,
      calm: calm(),
    });
  }
}
