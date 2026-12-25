// The desert at the top of the page. It lies still for a few seconds, then the wind comes up and carries the sand
// off into another landscape. Three sheets lie on top of each other: the sky, the sand, and what is drawn in ink.
import { currentMoment, onHour } from "./clock";
import { crest, fieldAt, inSight, project, SIZE, type Eye, type Field } from "./dunes";
import { drawHeavens } from "./heavens";
import { lerp, smooth } from "./math";
import { css, isDim, sandColours } from "./pastel";
import type { Ctx } from "./pencil";
import { Sand } from "./sand";
import { open2d, screenScale, showPicture } from "./stills";
import { heroView } from "./views";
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

export type Shown = {
  hour: number;
  live: boolean;
  /** Where the sun is, and the words, so the real controls can lie on top. */
  sun: [number, number];
  words: WordLink[];
  /** How far the wind has carried the dunes, or null if they can't be moved here. */
  metres: number | null;
  /** The reader has asked for less motion, so the wind waits until it is sent. */
  calm: boolean;
};

type Sheets = Record<"sky" | "sand" | "ink", HTMLCanvasElement>;

export class DuneShow {
  arc = { x0: 0, x1: 1, base: 0, rise: 0 };

  private sand: Sand | null;
  private eye: Eye = { W: 0, H: 0, F: 1, horizon: 0, up: 1 };
  private edge = 0;
  private words: Words | null = null;
  private sun: [number, number] = [0, 0];

  /** Where the wind started from, while it blows. */
  private from: number | null = null;
  private gone = 0;
  private rest = FIRST;
  private gust = BREEZE;
  private clock = 3;
  /** Where the great crests stood before, and how clearly that can still be seen. */
  private past: [Field, number][] = [];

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
  private off: () => void;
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
    this.off = onHour(this.redo);
    this.watch = new IntersectionObserver((entries) => {
      this.seen = entries[entries.length - 1].isIntersecting;
      this.run();
    });
    this.watch.observe(sheets.ink);
    this.sized = new ResizeObserver(() => {
      const { clientWidth: W, clientHeight: H } = sheets.ink;
      if (!W || (W === this.eye.W && H === this.eye.H)) return;
      const view = heroView(W, H);
      [this.eye, this.edge, this.arc] = [view.eye, view.edge, view.arc];
      this.words = new Words(view.words, this.eye, family);
      this.redo();
    });
    this.sized.observe(sheets.ink);
    document.addEventListener("visibilitychange", this.run);
  }

  leave() {
    this.left = true;
    this.off();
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
    this.past = [[fieldAt(blown), 0.5] as [Field, number], ...this.past.map(([f, a]): [Field, number] => [f, a * 0.4])].slice(0, 2);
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

  /** The hour or the size has changed: everything is drawn again with the next frame. */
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
      if (moves && currentMoment().settled && (this.rest -= dt) < 0) this.blow();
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

  private draw() {
    const { hour } = currentMoment();
    this.drawSky(hour);
    if (this.sand) {
      this.sand.lay(
        {
          field: fieldAt(blown),
          eye: this.eye,
          edge: this.edge,
          words: this.words!,
          drift: blown * DRIFT,
          hour,
          gust: (this.gust - BREEZE) / (1 - BREEZE),
          clock: this.clock,
        },
        screenScale(),
      );
      this.sand.show(this.gust, this.clock);
    } else showPicture(this.sheets.sand, "dunes");
    this.drawInk();
  }

  private skyHour = "";
  private drawSky(hour: number) {
    const key = `${hour} ${this.eye.W} ${this.eye.H}`;
    if (this.skyHour === key) return;
    this.skyHour = key;
    this.sun = drawHeavens(open2d(this.sheets.sky), this.eye.W, this.arc, hour);
  }

  private drawInk() {
    const { hour } = currentMoment();
    const c = open2d(this.sheets.ink);
    const ink = css(sandColours(hour).ink);
    if (this.sand) this.drawPast(c, ink);
    this.words!.draw(c, ink, screenScale(), blown * DRIFT, isDim(hour));
  }

  /** A dotted line where the great crests stood before the wind. */
  private drawPast(c: Ctx, ink: string) {
    const { eye } = this;
    c.save();
    c.setLineDash([1.2, 3.2]);
    c.lineWidth = 1.1;
    c.strokeStyle = ink;
    this.past.forEach(([field, clear], k) => {
      c.globalAlpha = clear * (k === 0 && this.from !== null ? smooth(0, 0.25, this.gone) : 1);
      for (let i = 0; i < 3; i++) {
        if (field[i * SIZE + 4] < 14) continue;
        const half = field[i * SIZE + 5] * 0.86;
        let on = false;
        c.beginPath();
        for (let v = -half; v <= half; v += 2) {
          const spot = crest(field, i, v);
          const [x, y] = project(eye, spot);
          if (x < 30 || x > eye.W - 30 || !inSight(field, eye, spot)) on = false;
          else {
            if (on) c.lineTo(x, y);
            else c.moveTo(x, y);
            on = true;
          }
        }
        c.stroke();
      }
    });
    c.restore();
  }

  private report() {
    const { hour, live } = currentMoment();
    this.tell({
      hour,
      live,
      sun: this.sun,
      words: this.words!.links(blown * DRIFT),
      metres: this.sand ? Math.round(blown * METRES) : null,
      calm: this.calm,
    });
  }
}
