// The roofs of the market trade places: all five go up in the air and come down one stall further along.
import { clamp, lerp, smooth, TAU } from "./math";
import type { Scene, Sing } from "./scene";

/** Where each roof lies on its stall: right, up, away, and how it is turned. Matches stall() in places-shaders.ts. */
const STALLS = [
  [-25.4, 7, 1.6, 0.26],
  [-13.2, 9, 4.6, -0.12],
  [0, 7.6, 2.2, 0.1],
  [12.6, 9.8, 5, -0.16],
  [25, 7, 1.6, -0.3],
];
const N = STALLS.length;
/** How long a roof is in the air. The last one has the whole market to cross. */
const SHORT = 3.4;
const LONG = 4.6;
/** They go one after the other. */
const GAP = 0.22;
const ALL = 5.6;
/** At first only the one in the middle stirs. */
const MIDDLE = 2;
const STIR = 3.4;

export function roofs(sing: Sing): Scene {
  /** Which stall each roof is on. */
  let on = STALLS.map((_, i) => i);
  let what: "rest" | "stir" | "trade" = "rest";
  let t = 0;
  let time = 0;
  let places = on.map((k) => STALLS[k]);
  let air = on.map(() => [0, 0]);

  const lie = () => {
    what = "rest";
    places = on.map((k) => STALLS[k]);
    air = on.map(() => [0, 0]);
  };

  const trade = (k: number, i: number) => {
    const far = k === N - 1;
    const u = clamp((t - (N - 1 - k) * GAP) / (far ? LONG : SHORT));
    const up = Math.sin(Math.PI * u) ** 0.8;
    const to = STALLS[(k + 1) % N];
    const [x, y, z, turn] = STALLS[k].map((v, j) => lerp(v, to[j], smooth(0, 1, u)));
    places[i] = [x, y + up * (far ? 11 : 3.6 + (i % 2) * 0.8), z + up * (far ? 4 : 0), turn];
    air[i] = [Math.sin(TAU * u) * 0.16 * (far ? 1 : -1), Math.min(1, up * 2.4)];
  };

  return {
    arrive() {
      if (what === "rest") [what, t] = ["stir", 0];
    },
    tap() {
      if (what === "trade") return;
      [what, t] = ["trade", 0];
      sing(12);
    },
    step(dt) {
      if (what === "rest") return;
      time += dt;
      t += dt;
      if (what === "stir") {
        if (t > STIR) return lie();
        const up = smooth(0, 1.2, t) * (1 - smooth(1.9, 3.2, t));
        const i = on.indexOf(MIDDLE);
        const [x, y, z, turn] = STALLS[MIDDLE];
        places[i] = [x, y + up * 3.4, z, turn];
        air[i] = [0.12 * Math.sin(t * 2.2) * up, Math.min(1, up * 2)];
      } else if (t > ALL) {
        on = on.map((k) => (k + 1) % N);
        lie();
        sing(7);
      } else on.forEach(trade);
    },
    still: lie,
    awake: () => what !== "rest",
    stirs: () => what !== "rest",
    moving: () => ({ "uRoof[0]": [4, places.flat()], "uAir[0]": [2, air.flat()], uTime: [1, [time]] }),
  };
}
