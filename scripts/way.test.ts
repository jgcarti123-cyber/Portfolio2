import assert from "node:assert/strict";
import { test } from "node:test";
import { BRISK, CAT, DOG, ENTRIES, EXITS, farShore, follow, onSheet, pool, STRIDE, trail, type Lie } from "../src/lib/desert/way.ts";

const SHEETS: [string, Lie, number, number][] = [
  ["desktop", { px: 9.6, x: 400, y: 200 }, 800, 16],
  ["phone", { px: 6.4, x: 195, y: 140 }, 390, 9],
];

test("the dog and the cat keep their feet dry", () => {
  for (const [x, y, z] of [DOG, CAT]) assert.ok(y >= 0 && pool(x, z) > 0.1, `wet feet at ${x.toFixed(1)}`);
  assert.ok(Math.abs(pool(0, farShore(0)!)) < 0.01);
  assert.equal(farShore(60), null);
});

for (const [size, lie, W, margin] of SHEETS)
  test(`steps lead down the margin from one place to the next, evenly (${size})`, () => {
    const inside = ([x, y]: [number, number]): [number, number] => [Math.max(0, Math.min(W, x)), y];
    for (const [from, to, x] of [
      [EXITS.dial, ENTRIES.oasis, W - margin],
      [EXITS.oasis, ENTRIES.market, margin],
    ] as const) {
      const a = inside(onSheet(lie, from));
      const b = inside(onSheet(lie, to));
      const steps = trail(a, [b[0], b[1] + 620], x, STRIDE);
      assert.ok(steps.length > 60);
      steps.forEach(({ at }, i) => {
        assert.ok(at[0] > -4 && at[0] < W + 4, `step ${i} at ${at}`);
        if (i) assert.ok(Math.abs(Math.hypot(at[0] - steps[i - 1].at[0], at[1] - steps[i - 1].at[1]) - STRIDE) < 1.5);
      });
      // Between the two bends it keeps to the margin, clear of the words.
      const straight = steps.filter(({ angle }) => Math.abs(Math.cos(angle)) < 0.35);
      assert.ok(straight.length > steps.length * 0.7);
      for (const { at } of straight) assert.ok(Math.abs(at[0] - x) < 7, `off the margin at ${at}`);
    }
  });

test("beside the reader they walk, never run, and stop where they mean to", () => {
  for (const [from, to] of [[0, 700], [700, 40], [100, 112]]) {
    let [at, speed] = [from, 0];
    let t = 0;
    for (; t < 120; t += 1 / 30) {
      const before = speed;
      speed = follow(speed, to - at, 1 / 30);
      at += speed / 30;
      assert.ok(Math.abs(speed) <= BRISK + 1e-9, "no faster than a walk");
      assert.ok(Math.abs(speed - before) <= 2.6, "no jolts");
      assert.ok((to - at) * Math.sign(to - from) > -2, "no overshooting");
      if (Math.abs(to - at) < 2 && speed === 0) break;
    }
    assert.ok(Math.abs(to - at) < 2.5, `stops at ${at.toFixed(1)}, not ${to}`);
    assert.ok(t > Math.abs(to - from) / BRISK, "takes its time");
  }
});
