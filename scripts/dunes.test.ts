import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { base, EYE, fieldAt, height, LANDS, lay, MOST, project, SIZE, type Eye } from "../src/lib/desert/dunes.ts";

// views.ts imports its neighbours the way the bundler reads them, without ".ts".
registerHooks({
  resolve: (name, context, next) => next(/^\.\/[a-z-]+$/.test(name) ? `${name}.ts` : name, context),
});
const { closeView, heroView, PHONE, SPAN } = await import("../src/lib/desert/views.ts");

test("every landscape has room for all its dunes, and stands in front of the reader", () => {
  for (const land of LANDS) {
    assert.ok(land.length <= MOST);
    for (const [, z, , tall, half, windward, lee] of land) {
      assert.ok(z > 100 && tall > 0 && half > 0);
      assert.ok(windward > lee, "the long side faces the wind");
    }
  }
});

test("dunes only ever travel downwind", () => {
  let before = fieldAt(0);
  for (let t = 0.01; t <= LANDS.length; t += 0.01) {
    const now = fieldAt(t);
    for (let o = 0; o < MOST * SIZE; o += SIZE) {
      // One that has sunk into the sand may come up again anywhere.
      if (before[o + 4] < 0.5 || now[o + 4] < 0.5) continue;
      assert.ok(now[o] >= before[o] - 0.01, `dune ${o / SIZE} went back at ${t.toFixed(2)}`);
    }
    before = now;
  }
});

test("one landscape runs into the next without a jump, and the round starts over", () => {
  for (let k = 1; k <= LANDS.length; k++) {
    const [arriving, there] = [fieldAt(k - 0.00001), fieldAt(k)];
    for (let x = -120; x <= 120; x += 40)
      for (let z = 80; z <= 400; z += 40) assert.ok(Math.abs(height(arriving, x, z) - height(there, x, z)) < 0.05);
  }
  assert.deepEqual(fieldAt(LANDS.length), fieldAt(0));
});

/** How far below the top edge of the drawing the highest sand is, in px. */
function air(eye: Eye, field: ReturnType<typeof lay>) {
  let top = Infinity;
  for (let z = 90; z < 420; z += 3)
    for (let sx = 0; sx <= eye.W; sx += 8) {
      const x = ((sx - eye.W / 2) * z) / eye.F;
      top = Math.min(top, project(eye, [x, height(field, x, z), z])[1]);
    }
  return top;
}

test("the tallest crest always stands just below the top, on every screen", () => {
  for (const [W, H] of [
    [1280, 300],
    [800, 300],
    [720, 300],
    [719, 262],
    [600, 262],
    [430, 262],
    [390, 262],
    [320, 262],
  ]) {
    const { eye } = heroView(W, H);
    for (let k = 0; k < LANDS.length; k++) {
      const top = air(eye, fieldAt(k));
      assert.ok(top > 11 && top < 17, `landscape ${k} is ${top.toFixed(1)}px down on ${W}px`);
      assert.ok(air(eye, fieldAt(k + 0.5)) > 11, `the wind carries ${k} over the edge on ${W}px`);
    }
  }
});

test("the dunes stay behind the words, whatever the wind does", () => {
  for (let t = 0; t < LANDS.length; t += 0.05)
    for (let x = -45; x <= 45; x += 5)
      assert.ok(height(fieldAt(t), x, 76) < 3, `sand over the words at ${t.toFixed(2)}`);
});

test("the horizon is as high as the eye, and the ground is nearly flat", () => {
  const { eye } = heroView(1280, 300);
  assert.equal(project(eye, [0, EYE, 200])[1], eye.horizon);
  assert.ok(Math.abs(base(10, 200, 0)) < 0.6);
});

test("the words run from margin to margin, with even gaps between them", () => {
  for (const W of [320, 360, 390, 430, 600, 719, 720, 768, 800]) {
    const margin = W < PHONE ? 20 : 52;
    const ink = (w: { text: string; sx: number; px: number }) =>
      SPAN[w.text as keyof typeof SPAN].map((v) => w.sx + v * w.px);
    const [home, shelf, skills, blog] = heroView(W, 300).words.map(ink);
    const gaps = [shelf[0] - home[1], skills[0] - shelf[1], blog[0] - skills[1]];
    assert.ok(
      Math.abs(home[0] - margin) < 0.01 && Math.abs(W - margin - blog[1]) < 0.01,
      `not at the margins of ${W}px`,
    );
    assert.ok(Math.abs(gaps[1] - gaps[2]) < 0.01 && Math.min(...gaps) > 8, `gaps of ${gaps.map(Math.round)} on ${W}px`);
    if (W < PHONE) assert.ok(Math.abs(gaps[0] - gaps[1]) < 0.01);
    const [convene] = closeView(W, 330).words.map(ink);
    assert.ok(Math.abs(W - margin - convene[1]) < 0.01);
  }
});
