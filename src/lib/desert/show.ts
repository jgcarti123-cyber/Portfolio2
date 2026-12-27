// The desert at the top of the page. It lies still for a few seconds, then the wind comes up and carries the sand
// off into another landscape. Two sheets lie on top of each other: the sand, and the words in ink.
import { EYE, type Eye } from "./dunes";
import { between, fitted, type Land, wander } from "./lands";
import { INK } from "./light";
import { lerp } from "./math";
import { Sand } from "./sand";
import { open2d, screenScale, showPicture } from "./stills";
import { heroView, PHONE } from "./views";
import { Words, type WordLink } from "./words";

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

/** How many landscapes' worth of wind there has been since the reader arrived. Kept while they visit other pages. */
let blown = 0;
/** The landscapes on the way, which are different for every reader. */
const way = wander();

export type Shown = {
  /** Where the words are, so the real links can lie on top. */
  words: WordLink[];
  /** How far the wind has carried the dunes, or null if they can't be moved here. */
  metres: number | null;
  /** The reader has asked for less motion, so the wind waits until it is sent. */
  calm: boolean;
};

type Sheets = Record<"sand" | "ink", HTMLCanvasElement>;

export class DuneShow {
  private sand: Sand | null;
  private eye: Eye = { W: 0, H: 0, F: 1, horizon: 0, up: EYE };
  private edge = 0;
  /** The landscapes, made to fit this sheet. */
  private lands: Land[] = [];
  private words: Words | null = null;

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
    private sheets: Sheets,
    private family: string,
    /** Called when something lying over the drawing has to move with it. */
    private tell: (shown: Shown) => void,
  ) {
    this.sand = Sand.on(sheets.sand);
    sheets.sand.addEventListener("webglcontextlost", this.onLost);
    sheets.sand.addEventListener("webglcontextrestored", this.onRestored);
    this.watch = new IntersectionObserver((entries) => {
      this.seen = entries[entries.length - 1].isIntersecting;
      this.run();
    });
    this.watch.observe(sheets.ink);
    this.sized = new ResizeObserver(() => {
      const { clientWidth: W, clientHeight: H } = sheets.ink;
      if (!W || (W === this.eye.W && H === this.eye.H)) return;
      const view = heroView(W, H);
      [this.eye, this.edge, this.lands] = [view.eye, view.edge, []];
      this.words = new Words(view.words, this.eye, family);
      this.redo();
    });
    this.sized.observe(sheets.ink);
    document.addEventListener("visibilitychange", this.run);
  }

  leave() {
    this.left = true;
    this.watch.disconnect();
    this.sized.disconnect();
    document.removeEventListener("visibilitychange", this.run);
    this.sheets.sand.removeEventListener("webglcontextlost", this.onLost);
    this.sheets.sand.removeEventListener("webglcontextrestored", this.onRestored);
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
    if (this.calm) {
      blown += 1;
      return this.redo();
    }
    this.from = blown;
    this.gone = 0;
    this.run();
  };

  private get calm() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  };
  private onRestored = () => {
    this.sand = Sand.on(this.sheets.sand);
    this.redo();
  };

  /** Everything is drawn again with the next frame. */
  private redo = () => {
    this.stale = true;
    this.run();
  };

  private run = () => {
    if (this.frame || this.left || !this.words || !this.seen || document.visibilityState !== "visible") return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.step);
  };

  private step = (now: number) => {
    this.frame = 0;
    if (this.left || !this.words || !this.seen || document.visibilityState !== "visible") return;
    const dt = Math.min(60, now - this.last);
    this.last = now;
    this.clock += dt / 1000;
    const moves = this.sand && !this.calm;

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
          words: this.words!,
          drift: blown * DRIFT,
          gust: (this.gust - BREEZE) / (1 - BREEZE),
          clock: this.clock,
        },
        screenScale(),
      );
      this.sand.show(this.gust, this.clock);
    } else showPicture(this.sheets.sand, this.eye.W < PHONE ? "dunes-phone" : "dunes");
    this.words!.draw(open2d(this.sheets.ink), INK, screenScale(), blown * DRIFT);
  }

  private report() {
    this.tell({
      words: this.words!.links(blown * DRIFT),
      metres: this.sand ? Math.round(blown * METRES) : null,
      calm: this.calm,
    });
  }
}
