import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { base, EYE, height, lay, MOST, project, type Eye } from "../src/lib/desert/dunes.ts";
import type { Land, Scape } from "../src/lib/desert/lands.ts";

// These import their neighbours the way the bundler reads them, without ".ts".
registerHooks({
  resolve: (name, context, next) => next(/^\.\/[a-z-]+$/.test(name) ? `${name}.ts` : name, context),
});
const { AIR, between, CLOSE, fitted, mirrored, PEAKS, SEAS, VALLEYS, wander } =
  await import("../src/lib/desert/lands.ts");
const { closeView, closeWay, heroView, lowView } = await import("../src/lib/desert/views.ts");
const { rng } = await import("../src/lib/desert/math.ts");

const ALL = [...VALLEYS, ...PEAKS, ...SEAS];
const SCREENS = [
  [800, 262],
  [720, 262],
  [719, 226],
  [430, 226],
  [390, 226],
  [320, 226],
];
/** Every land and every mirror image, each followed by one it can really turn into. */
const STEPS: [Land, Land][] = [];
for (const v of VALLEYS)
  for (const land of [...PEAKS, ...SEAS].flatMap((l) => [l, mirrored(l)])) STEPS.push([v, land], [land, mirrored(v)]);
for (const peak of PEAKS) for (const sea of SEAS) STEPS.push([peak, mirrored(sea)], [sea, peak]);

test("the painter has room for any landscape while it turns into any other", () => {
  for (const { dunes } of [...ALL, CLOSE]) {
    assert.ok(dunes.length * 2 <= MOST);
    for (const [, z, , tall, half, left, right] of dunes)
      assert.ok(z > 100 && tall > 0 && half > 0 && left > 0 && right > 0);
  }
});

test("the wind sets out from the valley and keeps coming back to one, by a different way every time", () => {
  const of = (land: Land, kind: Land[]) => kind.some((l) => l.look.taper === land.look.taper);
  const ways = [1, 2, 3, 4].map((seed) => wander(rng(seed)));
  for (const way of ways) {
    assert.equal(way(0), VALLEYS[0]);
    for (let k = 0; k < 60; k += 3) {
      assert.ok(of(way(k), VALLEYS));
      const [a, b] = [way(k + 1), way(k + 2)];
      assert.ok((of(a, PEAKS) && of(b, SEAS)) || (of(a, SEAS) && of(b, PEAKS)));
      for (const i of [k, k + 1]) assert.notDeepEqual(way(i).dunes, way(i + 3).dunes, "the same land twice running");
    }
    assert.equal(way(7), way(7), "a land stays what it was");
  }
  const told = ways.map((way) => JSON.stringify([1, 2, 3, 4, 5].map((k) => way(k).dunes[0])));
  assert.equal(new Set(told).size, ways.length);
});

test("a land and its mirror image are the same shape, turned round", () => {
  for (const land of ALL) {
    const twin = mirrored(land);
    const [f, g] = [lay(land.dunes), lay(twin.dunes)];
    for (let x = -120; x <= 120; x += 24)
      for (let z = 100; z <= 400; z += 25)
        assert.ok(Math.abs(height(land.look, f, x, z) - height(twin.look, g, -x, z)) < 0.01);
    assert.equal(twin.look.sun[0], -land.look.sun[0]);
  }
});

test("one landscape runs into the next without a jump", () => {
  for (const [a, b] of STEPS)
    for (const [near, land] of [
      [0.00001, a],
      [0.99999, b],
    ] as const) {
      const now = between(a, b, near);
      const field = lay(land.dunes);
      for (let x = -120; x <= 120; x += 40)
        for (let z = 80; z <= 400; z += 40)
          assert.ok(Math.abs(height(now.look, now.field, x, z) - height(land.look, field, x, z)) < 0.05);
    }
});

/** How far below the top edge of the drawing the highest sand is, in px. */
function air(eye: Eye, { look, field }: Scape, fine = 1) {
  let top = Infinity;
  for (let z = 90; z < 480; z += 4 / fine)
    for (let sx = 0; sx <= eye.W; sx += 10 / fine) {
      const x = ((sx - eye.W / 2) * z) / eye.F;
      top = Math.min(top, project(eye, [x, height(look, field, x, z), z])[1]);
    }
  return top;
}

test("the tallest crest always stands just below the top, on every screen", () => {
  for (const [W, H] of SCREENS) {
    const { eye } = heroView(W, H);
    ALL.forEach((land, k) => {
      const fit = fitted(land, eye);
      const top = air(eye, between(fit, fit, 0), 2);
      assert.ok(top > AIR - 9 && top < AIR + 3, `landscape ${k} is ${top.toFixed(1)}px down on ${W}px`);
    });
  }
});

test("the wind never flattens the dunes, nor carries them over the edge", () => {
  for (const [W, H] of [SCREENS[0], SCREENS[4]]) {
    const { eye } = heroView(W, H);
    STEPS.forEach(([a, b], k) => {
      const [from, to] = [fitted(a, eye), fitted(b, eye)];
      for (const t of [0.25, 0.4, 0.5, 0.6, 0.75]) {
        const top = air(eye, between(from, to, t));
        assert.ok(top > 0, `step ${k} is ${top.toFixed(1)}px down at ${t} on ${W}px`);
        assert.ok(top < (eye.horizon * 2) / 3, `step ${k} lies flat at ${t} on ${W}px: ${top.toFixed(0)}px down`);
      }
    });
  }
});

test("the sand in front of the dunes stays flat, whatever the wind does", () => {
  const { eye } = heroView(800, 262);
  for (const [a, b] of STEPS)
    for (const t of [0, 0.3, 0.5, 0.7]) {
      const { look, field } = between(fitted(a, eye), fitted(b, eye), t);
      for (let x = -45; x <= 45; x += 9) {
        // Only the foot of a wave comes nearer.
        assert.ok(height(look, field, x, 64) < 1.5);
        assert.ok(height(look, field, x, 76) < 4);
      }
    }
});

test("the horizon is as high as the eye, and the ground is nearly flat", () => {
  const { eye } = heroView(1280, 262);
  assert.equal(project(eye, [0, EYE, 200])[1], eye.horizon);
  assert.ok(Math.abs(base(10, 200, 0)) < 0.6);
});

test("the last word has nearly flat sand behind it", () => {
  for (const W of [800, 390]) {
    const { eye, look, field } = closeView(W, 330);
    for (let x = -60; x <= 60; x += 6) assert.ok(height(look, field, x, 70) < 1, `a dune in the way on ${W}px`);
    assert.ok(Math.abs(air(eye, { look, field }) - AIR) < 7);
  }
});

test("the way to the last word runs along the very edge of the dune", () => {
  for (const W of [800, 390]) {
    const { look, field } = closeView(W, 330);
    const way = closeWay(W);
    const at = (x: number, z: number) => height(look, field, x, z);
    way.forEach(([x, z], i) => {
      const [[ax, az], [bx, bz]] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]];
      const far = Math.hypot(bx - ax, bz - az);
      const [nx, nz] = [((az - bz) / far) * 12, ((bx - ax) / far) * 12];
      assert.ok(at(x, z) > at(x + nx, z + nz) && at(x, z) > at(x - nx, z - nz), `beside the edge at ${i} on ${W}px`);
    });
    assert.ok(way[0][1] > way.at(-1)![1], "it comes nearer");
  }
});

test("the low dunes over the other pages fill their strip and no more", () => {
  for (const page of ["shelf", "skills", "blog"] as const)
    for (const [W, H] of [
      [800, 170],
      [719, 150],
      [390, 150],
      [320, 150],
    ]) {
      const { eye, look, field } = lowView(page, W, H);
      const top = air(eye, { look, field }, 2);
      assert.ok(top > AIR - 9 && top < AIR + 3, `${page} is ${top.toFixed(1)}px down on ${W}px`);
    }
});
