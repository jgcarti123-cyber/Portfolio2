// The pencil drawings that go with AIVA's ideas (components/desert/Ideas.tsx), each no more than a line or two.
import { clamp, lerp, rng } from "./math";
import { pen, ring, tooth, type Stroke } from "./pencil";
import type { Sheet } from "./sketches";

type Point = [x: number, y: number];
/** Something the pencil does: a line, or a number of dots. `red` is drawn in the accent colour. */
type Mark = { red?: boolean } & ({ line: Point[]; stroke?: Stroke } | { dots: Point[]; size: number });

const along = (n: number, at: (t: number) => Point) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const TURN = Math.PI * 2;
/** How far a dot is to the pencil, next to a line that long. */
const DOT = 0.035;

/** A curve through all of the points. */
function through(points: Point[], fine = 9): Point[] {
  const last = points.length - 1;
  return along(last * fine, (t) => {
    const k = Math.min(last - 1, Math.floor(t * last));
    const u = t * last - k;
    const [a, b, c, d] = [k - 1, k, k + 1, k + 2].map((i) => points[clamp(i, 0, last)]);
    const on = (j: 0 | 1) =>
      b[j] +
      0.5 * u * (c[j] - a[j] + u * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + u * (3 * (b[j] - c[j]) + d[j] - a[j])));
    return [on(0), on(1)];
  });
}

const straight: Stroke = { wobble: 0.3 };
const faint: Stroke = { width: 1, alpha: 0.55 };

/** The drawings, from -1 to 1 both ways, in the order the pencil makes them. */
const MARKS: (() => Mark[])[] = [
  // The harness: round and round, until it is done.
  () => {
    const loops = along(190, (t) => {
      const open = Math.min(1, Math.sin(Math.PI * t) * 2.6);
      const a = t * TURN * 4;
      return [Math.sin(a) * 0.66 * open, lerp(-1, 1, t) - Math.cos(a) * 0.2 * open];
    });
    return [{ line: loops }];
  },
  // One server in the middle, and what it is wired to: a control unit, a relay and a ticket.
  () => {
    const legs = [-0.2, 0, 0.2].map((x): Mark => ({
      line: [
        [x, -0.96],
        [x, -0.84],
      ],
      stroke: straight,
    }));
    return [
      { dots: [[0, 0.02]], size: 4.4, red: true },
      {
        line: [
          [0, -0.1],
          [0, -0.36],
        ],
        stroke: straight,
      },
      {
        line: [
          [-0.32, -0.84],
          [0.32, -0.84],
          [0.32, -0.36],
          [-0.32, -0.36],
          [-0.32, -0.85],
        ],
        stroke: straight,
      },
      ...legs,
      {
        line: [
          [-0.1, 0.1],
          [-0.42, 0.36],
        ],
        stroke: straight,
      },
      {
        line: [
          [-1, 0.86],
          [-0.8, 0.86],
          [-0.8, 0.5],
          [-0.54, 0.5],
          [-0.54, 0.86],
          [-0.28, 0.86],
          [-0.28, 0.5],
          [-0.1, 0.5],
        ],
        stroke: straight,
      },
      {
        line: [
          [0.1, 0.1],
          [0.42, 0.36],
        ],
        stroke: straight,
      },
      {
        line: [
          [0.22, 0.42],
          [0.96, 0.42],
          [0.96, 0.92],
          [0.22, 0.92],
          [0.22, 0.41],
        ],
        stroke: straight,
      },
      {
        line: [
          [0.38, 0.6],
          [0.8, 0.6],
        ],
        stroke: faint,
      },
      {
        line: [
          [0.38, 0.75],
          [0.64, 0.75],
        ],
        stroke: faint,
      },
    ];
  },
  // Search: a great many things, and the one that was looked for.
  () => {
    const R = rng(5);
    const [x, y] = [0.3, 0.05];
    const many = Array.from({ length: 150 }, (): Point => {
      const a = R() * TURN;
      const far = Math.sqrt(R());
      return [Math.cos(a) * far, Math.sin(a) * far * 0.8];
    });
    return [
      { dots: many.filter((p) => Math.hypot(p[0] - x, p[1] - y) > 0.3), size: 1 },
      { line: ring(x, y, 0.23, 0.23), stroke: straight },
      { dots: [[x, y]], size: 4.4, red: true },
    ];
  },
  // A brain asleep, from above. What it dreams, the folds on the right, is only dotted: that part isn't finished.
  () => {
    // Out from the cleft, round in five lobes, and back up the cleft.
    const rim = (t: number): Point => {
      const a = Math.PI * t;
      const lobe = 0.9 + 0.13 * Math.abs(Math.sin(a * 5)) ** 0.7;
      return [0.05 + Math.sin(a) ** 0.75 * 0.74 * lobe, -Math.cos(a) * 0.98 * lobe];
    };
    const half = (side: number) =>
      [
        ...along(120, rim),
        ...along(20, (t): Point => [0.05 + 0.025 * Math.sin(t * TURN * 1.5), lerp(0.88, -0.88, t)]),
      ].map(([x, y]): Point => [side * x, y]);
    // Each fold comes in from between two lobes.
    const fold = (side: number, k: number, n: number) => {
      const [x, y] = rim(k / 5);
      return along(n, (t) => [side * lerp(x, 0.2, t), y * lerp(1, 0.86, t) + Math.sin(t * TURN) * 0.09]);
    };
    const four = [1, 2, 3, 4];
    return [
      { line: half(-1) },
      ...four.map((k): Mark => ({ line: fold(-1, k, 24), stroke: { width: 1.2 } })),
      { line: half(1) },
      ...four.map((k): Mark => ({ dots: fold(1, k, 11).slice(1), size: 1.15, red: true })),
    ];
  },
  // Checked one by one, and one that did not pass.
  () =>
    Array.from({ length: 9 }, (_, k): Mark => {
      const y = lerp(-0.8, 0.8, k / 8);
      const line: Point[] = [
        [-0.62, y + 0.02],
        [0.62, y - 0.03],
      ];
      return k === 6 ? { line, stroke: { width: 2 }, red: true } : { line };
    }),
  // A line to sign on, and someone who signs.
  () => [
    {
      line: [
        [-1, 0.44],
        [1, 0.42],
      ],
      stroke: faint,
    },
    {
      line: through([
        [-0.62, -0.3],
        [-0.38, -0.42],
        [-0.34, 0.1],
        [-0.5, 0.36],
        [-0.72, 0.2],
        [-0.4, 0.02],
        [-0.14, 0.02],
        [-0.18, 0.2],
        [-0.02, 0.18],
        [0.06, 0],
        [0.1, 0.18],
        [0.24, 0.02],
        [0.3, 0.2],
        [0.5, 0.06],
        [0.98, 0.02],
      ]),
      stroke: { width: 1.8, wobble: 0.2 },
      red: true,
    },
  ],
];

const long = (line: Point[]) =>
  line.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0), 0);

/** The first stretch of a line, `far` along it. */
function start(line: Point[], far: number): Point[] {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [[x0, y0], [x, y]] = [line[i - 1], line[i]];
    const step = Math.hypot(x - x0, y - y0);
    if (step >= far) return [...out, [lerp(x0, x, far / step), lerp(y0, y, far / step)]];
    out.push([x, y]);
    far -= step;
  }
  return out;
}

/** Draws idea `i` as far as the pencil has got with it, 0 to 1. */
export function idea({ c, W, H, ink, accent }: Sheet, i: number, done = 1) {
  const s = Math.min(W, H) / 2 - 4;
  // A sharper pencil for a small drawing.
  const fine = Math.min(1, s / 36);
  const marks = MARKS[i]();
  const lengths = marks.map((m) => ("line" in m ? long(m.line) : m.dots.length * DOT));
  let left = lengths.reduce((a, b) => a + b, 0) * done;
  const place = ([x, y]: Point): Point => [W / 2 + x * s, H / 2 + y * s];
  marks.forEach((m, k) => {
    if (left <= 0) return;
    c.strokeStyle = c.fillStyle = m.red ? accent : ink;
    if ("line" in m) {
      const line = left < lengths[k] ? start(m.line, left) : m.line;
      const { width = 1.4, wobble = 0.6, ...stroke } = m.stroke ?? {};
      pen(c, line.map(place), { seed: i * 5 + k + 3, ...stroke, width: width * fine, wobble: wobble * fine });
    } else {
      c.globalAlpha = 0.85;
      for (const dot of m.dots.slice(0, Math.ceil(left / DOT))) {
        const [x, y] = place(dot);
        c.beginPath();
        c.arc(x, y, m.size * fine, 0, TURN);
        c.fill();
      }
    }
    left -= lengths[k];
  });
  c.globalAlpha = 1;
  tooth(c, 0.5);
}
