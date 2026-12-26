// What the three places have in common when something happens in them. Each has a scene: climber.ts, chase.ts, roofs.ts.
import type { Ctx } from "./pencil";
import type { Moving } from "./places";
import type { Light } from "./sketches";
import type { Lie } from "./way";

/** What a scene has to know about the sheet it plays on. */
export type Stage = { W: number; H: number; phone: boolean; lie: Lie; light: Light };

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
  /** Something moves that the land shows: its shape, a shadow or a light. */
  stirs(): boolean;
  moving(stage: Stage): Moving;
  /** Draws whoever is there, over the land. */
  draw?(c: Ctx, stage: Stage): void;
};

/** Plays a note, some semitones from D. */
export type Sing = (semitones: number) => void;
