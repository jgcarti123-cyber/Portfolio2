// What play.ts asks of the scene at the oasis, which is in chase.ts.
import type { Ctx } from "./pencil";
import type { Lie } from "./way";

/** What the scene has to know about the sheet it plays on. */
export type Stage = { W: number; H: number; phone: boolean; lie: Lie };

export type Scene = {
  /** The place has come into view for the first time. */
  arrive(): void;
  /** Someone touched the ground at this place, in metres. */
  tap(x: number, z: number): void;
  step(dt: number, stage: Stage): void;
  /** How things stand for whoever asked for less motion. */
  still(stage: Stage): void;
  /** Something goes on, so there has to be another frame. */
  awake(): boolean;
  /** Draws whoever is there, over the land. */
  draw(c: Ctx, stage: Stage): void;
};

/** Plays a note, some semitones from D. */
export type Sing = (semitones: number) => void;
