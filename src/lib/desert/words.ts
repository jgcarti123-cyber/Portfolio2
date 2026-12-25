// The words standing in the sand: letters, the drift they are buried in, and the shadow they throw.
import type { CSSProperties } from "react";
import { base, type Eye } from "./dunes";
import { clamp, lerp, noise, rng } from "./math";
import { fillWord, wordWidth, type Ctx } from "./pencil";

export type WordSpec = {
  text: string;
  /** Left edge and size on the sheet, in px. */
  sx: number;
  px: number;
  /** How far off it stands. */
  z: number;
  /** How deep it is buried, as a share of its size. */
  sink: number;
  /** Further words are fainter, though less so when the light is low. */
  tone: number;
};

/** The letters are kept at this size, one word to a quarter of the sheet, for the shadows. */
const MASK = 1024;
const TALL = 230;

export type WordLink = { text: string; box: CSSProperties; clipPath: string };

export class Words {
  private words: (WordSpec & { wide: number })[];
  private stamps = new Map<string, HTMLCanvasElement>();

  constructor(
    specs: WordSpec[],
    private eye: Eye,
    private family: string,
  ) {
    const c = document.createElement("canvas").getContext("2d")!;
    this.words = specs.map((w) => ({ ...w, wide: wordWidth(c, w.text, w.px, family) }));
  }

  /** The words as they stand in the desert, each on the drifting ground at its feet. */
  stand(drift: number) {
    const { W, F } = this.eye;
    return this.words.map((w) => {
      const k = w.z / F;
      const x0 = (w.sx - W / 2) * k;
      const x1 = x0 + w.wide * k;
      const size = w.px * k;
      let ground = 0;
      for (let i = 0; i <= 8; i++) ground += base(lerp(x0, x1, i / 8), w.z - 1, drift) / 9;
      return { x0, x1, size, z: w.z, y0: ground - size * w.sink, share: ((w.wide / w.px) * TALL + 8) / MASK };
    });
  }

  mask() {
    const cv = document.createElement("canvas");
    cv.width = cv.height = MASK;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#fff";
    this.words.forEach((w, i) => fillWord(c, w.text, 8, (i * MASK) / 4 + 192, TALL, this.family));
    return cv;
  }

  /** The top of the sand in front of a word, left to right. */
  private sand(w: WordSpec & { wide: number }, drift: number) {
    const { W, H, F, horizon, up } = this.eye;
    const line: [number, number][] = [];
    for (let x = w.sx - 9; x <= w.sx + w.wide + 9; x += 3) {
      let top = H;
      for (let z = 48; z < w.z; z += 2.5) {
        const heap = 0.55 * Math.max(0, 1 - Math.abs(z - w.z + 1.2) / 3) * (0.35 + noise(x * 0.05 + w.z, 3));
        top = Math.min(top, horizon + (F * (up - base(((x - W / 2) * z) / F, z, drift) - heap)) / z);
      }
      line.push([x, top]);
    }
    return line;
  }

  /** A word with a little of the paper showing through it. */
  private stamp(w: WordSpec & { wide: number }, ink: string, scale: number) {
    const key = `${w.text}${ink}${scale}`;
    const kept = this.stamps.get(key);
    if (kept) return kept;
    if (this.stamps.size > 12) this.stamps.clear();
    const cv = document.createElement("canvas");
    cv.width = Math.ceil((w.wide + 8) * scale);
    cv.height = Math.ceil(w.px * 1.4 * scale);
    const c = cv.getContext("2d")!;
    c.scale(scale, scale);
    c.fillStyle = ink;
    fillWord(c, w.text, 4, w.px, w.px, this.family);
    c.globalCompositeOperation = "destination-out";
    const R = rng(9);
    for (let i = 0; i < w.wide * w.px * 0.16; i++) {
      c.globalAlpha = R() * 0.34;
      c.fillRect(4 + R() * w.wide, w.px * (0.2 + R()), 0.8, 0.8);
    }
    this.stamps.set(key, cv);
    return cv;
  }

  draw(c: Ctx, ink: string, scale: number, drift: number, dim: boolean) {
    const { F, horizon, up } = this.eye;
    const feet = this.stand(drift);
    // The furthest first.
    for (let i = this.words.length - 1; i >= 0; i--) {
      const w = this.words[i];
      const y = horizon + (F * (up - feet[i].y0)) / w.z;
      const line = this.sand(w, drift);
      const tone = 1 - (1 - w.tone) * (dim ? 0.25 : 1);
      c.save();
      c.beginPath();
      c.moveTo(w.sx - 20, 0);
      line.forEach((p) => c.lineTo(...p));
      c.lineTo(w.sx + w.wide + 20, 0);
      c.clip();
      c.globalAlpha = tone;
      c.drawImage(this.stamp(w, ink, scale), w.sx - 4, y - w.px, w.wide + 8, w.px * 1.4);
      c.restore();
      c.strokeStyle = ink;
      c.globalAlpha = 0.85 * tone;
      c.lineWidth = 1.1;
      c.beginPath();
      line.forEach((p) => c.lineTo(...p));
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  /** The box of every word, and the part of it above the sand, for real links laid over the drawing. */
  links(drift: number): WordLink[] {
    const { F, horizon, up } = this.eye;
    const c = document.createElement("canvas").getContext("2d")!;
    const feet = this.stand(drift);
    return this.words.map((w, i) => {
      c.font = `600 ${w.px}px ${this.family}`;
      const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = c.measureText(w.text);
      const top = horizon + (F * (up - feet[i].y0)) / w.z - (w.px - ascent - descent) / 2 - ascent;
      const sand = this.sand(w, drift)
        .reverse()
        .map(([x, y]) => `${clamp(x - w.sx, 0, w.wide).toFixed(1)}px ${(y - top).toFixed(1)}px`);
      return {
        text: w.text,
        box: { left: w.sx, top, width: w.wide, height: w.px, fontSize: w.px },
        clipPath: `polygon(0 0, 100% 0, ${sand.join(", ")})`,
      };
    });
  }
}
