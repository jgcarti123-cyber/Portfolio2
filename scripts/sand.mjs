/* Paints the sand that is swept behind the words that matter, in public/desert: node scripts/sand.mjs
   One long stroke for each size of letter, so the grain stays the size it has in the dunes, and an end that any
   length of it can break off with. Used by .swept in src/app/desert.css. */
import sharp from "sharp";

// Two for every pixel of the page.
const DENSITY = 2;
const SAND = ["#ffe9c8", "#ffd3a3", "#ffb487"].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const STROKES = [
  { name: "sand-l", width: 300, height: 60, seed: 11 },
  { name: "sand-m", width: 420, height: 38, seed: 23 },
  { name: "sand-s", width: 200, height: 17, seed: 5 },
];
const END = { width: 60, height: 60, seed: 41 };

/** Chance, the same every time it is painted. */
function chance(seed) {
  let at = seed;
  return () => (at = (at * 16807) % 2147483647) / 2147483647;
}

/** Slow, soft changes between 0 and 1. */
function drift(random) {
  const grid = Array.from({ length: 4096 }, random);
  const point = (x, y) => grid[(x & 63) + (y & 63) * 64];
  return (x, y) => {
    const [left, top] = [Math.floor(x), Math.floor(y)];
    const [a, b] = [x - left, y - top].map((t) => t * t * (3 - 2 * t));
    const upper = point(left, top) * (1 - a) + point(left + 1, top) * a;
    const lower = point(left, top + 1) * (1 - a) + point(left + 1, top + 1) * a;
    return upper * (1 - b) + lower * b;
  };
}

async function paint({ name, width, height, seed }, colourOf) {
  const [w, h] = [width * DENSITY, height * DENSITY];
  const random = chance(seed);
  const colour = colourOf(random, drift(random), h);
  const pixels = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const grain = colour(x, y / h, x / w, y);
      if (grain) pixels.set([...grain, 255], (y * w + x) * 4);
    }
  const file = `public/desert/${name}.webp`;
  const { size } = await sharp(pixels, { raw: { width: w, height: h, channels: 4 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(file);
  console.log(file, `${w}×${h}`, `${(size / 1024).toFixed(1)} KB`);
}

for (const stroke of STROKES)
  await paint(stroke, (random, soft, h) => (x, v, _, y) => {
    const along = x / h;
    // It starts low and thin, is fullest a letter further on, and its edges wander the way a crest does.
    const start = Math.max(0, 1 - along / 0.75);
    const top =
      0.16 + 0.22 * start * start + 0.06 * Math.sin(along * 1.3 + stroke.seed) + (soft(along * 1.4, 3) - 0.5) * 0.26;
    const foot = 0.9 + 0.04 * Math.sin(along * 1.1 + 2 * stroke.seed) + (soft(along * 1.7, 9) - 0.5) * 0.16;
    const near = (along - 0.02 - 0.12 * soft(v * 4, 17)) / 0.3;
    const full = Math.min((v - top) / 0.17, (foot - v) / 0.1, near);
    if (full <= soft(x * 0.35, y * 0.35) * 0.55 + random() * 0.45) return null;
    const shade = random() * 0.6 + v * 0.7;
    return SAND[shade > 0.85 ? 2 : shade > 0.35 ? 1 : 0];
  });

// Whole on the left, gone on the right. Only what it covers matters, not its colour.
await paint({ name: "sand-end", ...END }, (random, soft) => (x, v, u, y) => {
  const left = (1 - u - 0.14 * soft(v * 5, 7)) / 0.72;
  return left > soft(x * 0.35, y * 0.35) * 0.55 + random() * 0.45 ? [0, 0, 0] : null;
});
