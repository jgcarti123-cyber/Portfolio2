// The way over the dunes from project to project, and how far along it the reader is.
// (No imports, so the tests can load this file on its own.)

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export type Climb = {
  /** The outline of the dunes, left to right, in px within the section. */
  line: [x: number, y: number][];
  /** Walked from right to left. */
  back: boolean;
  /** Top and bottom of the drawing. */
  top: number;
  bottom: number;
};

/** One px of the way. On a dune the steps are seen from the side, elsewhere from above. */
export type Place = { x: number; y: number; dune: boolean };

export type Route = {
  places: Place[];
  /** The stretch of the way that crosses each climb. */
  climbs: [from: number, to: number][];
  /** Pairs of a height in the section and the place someone reading at that height has walked to. */
  marks: [y: number, place: number][];
};

/**
 * Up and over every climb, then down the margin beside the project to the next one. `inset` is how far from the sides
 * the climbs are entered and left, `margin` where the way runs down the side, and `end` the height it stops at.
 */
export function planRoute(climbs: Climb[], W: number, { inset, margin, end }: { inset: number; margin: number; end: number }): Route {
  const corners: Place[] = [];
  const spans: [number, number][] = [];
  climbs.forEach(({ line, back }, i) => {
    const over = line.filter(([x]) => x >= inset && x <= W - inset);
    if (back) over.reverse();
    if (i) down(over[0][1] - 6, climbs[i - 1].back);
    const from = corners.length;
    for (const [x, y] of over) corners.push({ x, y, dune: true });
    spans.push([from, corners.length - 1]);
  });
  down(end, climbs[climbs.length - 1].back);

  /** Out to the margin on the side the last climb ended, and down it. */
  function down(to: number, left: boolean) {
    const last = corners[corners.length - 1];
    const x = left ? margin : W - margin;
    const n = Math.max(2, Math.round((to - last.y) / 6));
    for (let k = 1; k < n; k++) {
      const sway = Math.sin(k * 0.23) * Math.min(3, margin * 0.13) * clamp((k / n) * 4);
      corners.push({ x: lerp(last.x, x, ease(clamp(k / 7))) + sway, y: lerp(last.y, to, k / n), dune: false });
    }
  }

  // A place for every px walked.
  const places: Place[] = [corners[0]];
  const at = [0];
  for (let i = 1; i < corners.length; i++) {
    const [a, b] = [corners[i - 1], corners[i]];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y)));
    for (let k = 1; k <= n; k++) places.push({ x: lerp(a.x, b.x, k / n), y: lerp(a.y, b.y, k / n), dune: a.dune && b.dune });
    at[i] = places.length - 1;
  }
  const stretches = spans.map(([a, b]): [number, number] => [at[a], at[b]]);
  // A climb is crossed while its drawing passes the middle of the window.
  const marks = climbs.flatMap(({ top, bottom }, i): [number, number][] => [
    [top - 40, stretches[i][0]],
    [bottom + 54, stretches[i][1]],
  ]);
  marks.push([Math.max(end + 46, marks[marks.length - 1][0] + 1), places.length - 1]);
  return { places, climbs: stretches, marks };
}

/** Where on the way someone reading at this height has got to. */
export function reached({ marks }: Route, y: number) {
  if (y <= marks[0][0]) return marks[0][1];
  for (let i = 1; i < marks.length; i++) {
    const [[y0, a], [y1, b]] = [marks[i - 1], marks[i]];
    if (y < y1) return lerp(a, b, (y - y0) / (y1 - y0));
  }
  return marks[marks.length - 1][1];
}
