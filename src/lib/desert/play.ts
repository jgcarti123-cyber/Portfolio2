// Plays what happens at the oasis while it can be seen: a small moment when it first comes into view, and the whole
// scene when it is touched.
import { playNote } from "@/lib/sound";
import { chase } from "./chase";
import { calm } from "./companion";
import { HEADROOM, sheetLie } from "./places";
import type { Stage } from "./scene";
import { open2d } from "./stills";
import { PHONE } from "./views";
import { PITCH } from "./way";

/** It has arrived when this much of it can be seen, above the last eighth of the window. */
const ENOUGH = 0.9;

export class Play {
  private scene = chase(playNote);
  private seen = false;
  private frame = 0;
  private last = 0;
  private watches: { disconnect(): void }[];

  /** `life` is a sheet over the land, on which whoever is there is drawn. */
  constructor(private life: HTMLCanvasElement) {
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
    near.observe(life);
    whole.observe(life.parentElement!);
    sized.observe(life);
    this.watches = [near, whole, sized];
  }

  leave() {
    this.watches.forEach((w) => w.disconnect());
    cancelAnimationFrame(this.frame);
    this.frame = -1;
  }

  private stage(): Stage {
    const { clientWidth: W, clientHeight: H } = this.life;
    return { W, H, phone: W < PHONE, lie: sheetLie("oasis", W) };
  }

  /** A touch, in px from the top left of the place. Without one, it is somewhere in the middle. */
  tap(at?: { x: number; y: number }) {
    if (calm()) return;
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
    else scene.step(Math.min(0.05, went), stage);
    scene.draw(open2d(life), stage);
    if (!calm() && scene.awake()) this.frame = requestAnimationFrame(this.draw);
  };
}
