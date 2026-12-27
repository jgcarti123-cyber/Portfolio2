// Plays what happens in a place while it can be seen: a small moment when it first comes into view, and the whole scene
// when it is touched.
import { playNote } from "@/lib/sound";
import { chase } from "./chase";
import { onHour } from "./clock";
import { calm } from "./companion";
import { canMove, HEADROOM, paintPlace, repaintPlace, sheetLie } from "./places";
import { roofs } from "./roofs";
import type { Scene, Sing, Stage } from "./scene";
import { lightNow } from "./sheet";
import { open2d } from "./stills";
import { PHONE } from "./views";
import { PITCH, type PlaceName } from "./way";

/** The places where something happens. */
export type Lively = Exclude<PlaceName, "dial">;
const SCENES: Record<Lively, (sing: Sing) => Scene> = { oasis: chase, market: roofs };
/** It has arrived when this much of it can be seen, above the last eighth of the window. */
const ENOUGH = 0.9;
/** Drawing the land is the heavy part. If frames take longer than this, in seconds, it is drawn at every other one. */
const SLOW = 1 / 42;

export class Play {
  private scene: Scene;
  private light = lightNow();
  private seen = false;
  private frame = 0;
  private last = 0;
  /** How long frames take while the land is drawn, and at which of them it is. */
  private pace = 1 / 60;
  private every = 1;
  private count = 0;
  /** The land still shows what moved a moment ago. */
  private stale = false;
  private stops: (() => void)[] = [];

  constructor(
    private name: Lively,
    private land: HTMLCanvasElement,
    /** Whoever is there is drawn on a sheet over the land. */
    private life: HTMLCanvasElement | null,
  ) {
    this.scene = SCENES[name](playNote);
    this.stops.push(
      onHour(() => {
        this.light = lightNow();
        this.run();
      }),
    );
    const near = new IntersectionObserver((entries) => {
      this.seen = entries[entries.length - 1].isIntersecting;
      this.run();
    });
    const whole = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.intersectionRatio >= ENOUGH)) return;
        whole.disconnect();
        if (!calm()) this.scene.arrive();
        this.run();
      },
      { threshold: ENOUGH, rootMargin: "0px 0px -12% 0px" },
    );
    const sized = new ResizeObserver(this.run);
    near.observe(land);
    whole.observe(land.parentElement!);
    sized.observe(land);
    this.stops.push(() => [near, whole, sized].forEach((o) => o.disconnect()));
  }

  leave() {
    this.stops.forEach((stop) => stop());
    cancelAnimationFrame(this.frame);
    this.frame = -1;
  }

  private stage(): Stage {
    const { clientWidth: W, clientHeight: H } = this.land;
    return { W, H, phone: W < PHONE, lie: sheetLie(this.name, W), light: this.light };
  }

  /** Draws the land, in the light of the hour. */
  paint() {
    this.light = lightNow();
    const now = () => {
      const stage = this.stage();
      if (calm()) this.scene.still(stage);
      return this.scene.moving(stage);
    };
    void paintPlace(this.land, this.name, now);
    this.run();
  }

  /** A touch, in px from the top left of the place. Without one, it is somewhere in the middle. */
  tap(at?: { x: number; y: number }) {
    // Where nobody is drawn over the land, only the land itself could answer.
    if (calm() || !(this.life || canMove(this.name))) return;
    const { W, H, lie } = this.stage();
    const { x, y } = at ?? { x: W * 0.55, y: (H - HEADROOM) * 0.7 };
    this.scene.tap((x - W / 2) / lie.px, (lie.y - HEADROOM - y) / (lie.px * Math.sin(PITCH)));
    this.run();
  }

  private run = () => {
    if (this.frame || !this.seen) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.draw);
  };

  private draw = (now: number) => {
    this.frame = 0;
    const stage = this.stage();
    if (!this.seen || !stage.W) return;
    const { scene, life } = this;
    const went = Math.max(0, now - this.last) / 1000;
    this.last = now;
    if (calm()) scene.still(stage);
    else {
      scene.step(Math.min(0.05, went), stage);
      this.keepUp(went, stage);
    }
    if (life && scene.draw) scene.draw(open2d(life), stage);
    if (!calm() && (scene.awake() || this.stale)) this.frame = requestAnimationFrame(this.draw);
  };

  /** Draws the land again while something in it moves, and once more when that has come to rest. */
  private keepUp(went: number, stage: Stage) {
    const { scene } = this;
    const stirs = scene.stirs();
    if (!stirs && !this.stale) return void (this.count = 0);
    this.count++;
    // The first frames are always slow.
    if (this.count > 6 && went < 0.25) this.pace += (went - this.pace) * 0.08;
    if (this.every === 1 && this.pace > SLOW) this.every = 2;
    if (stirs && this.count % this.every) return void (this.stale = true);
    repaintPlace(this.land, this.name, scene.moving(stage));
    this.stale = stirs;
  }
}
