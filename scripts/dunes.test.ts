import assert from "node:assert/strict";
import { test } from "node:test";
import { base, crest, fieldAt, height, LANDS, lay, MOST, project, SIZE, type Eye } from "../src/lib/desert/dunes.ts";
import { sandColours } from "../src/lib/desert/pastel.ts";

const EYE: Eye = { W: 800, H: 380, F: 740, horizon: 156, up: 14 };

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
  for (let k = 0; k < LANDS.length; k++) {
    const settled = lay(LANDS[(k + 1) % LANDS.length]);
    const arriving = fieldAt(k + 0.99999);
    fieldAt(k + 1).forEach((v, i) => assert.ok(Math.abs(v - settled[i]) < 0.001));
    for (let x = -120; x <= 120; x += 40)
      for (let z = 80; z <= 400; z += 40) assert.ok(Math.abs(height(arriving, x, z) - height(settled, x, z)) < 0.05);
  }
});

test("the dunes stay behind the words, whatever the wind does", () => {
  for (let t = 0; t < LANDS.length; t += 0.05)
    for (let x = -45; x <= 45; x += 5) assert.ok(height(fieldAt(t), x, 76) < 3, `sand over the words at ${t.toFixed(2)}`);
});

test("a crest is as high as the dune under it", () => {
  const field = lay(LANDS[0]);
  for (const v of [-60, 0, 60]) {
    const [x, y, z] = crest(field, 0, v);
    assert.ok(Math.abs(height(field, x, z) - y) < 0.6);
  }
  assert.ok(Math.abs(base(10, 200, 0)) < 0.6);
  assert.equal(project(EYE, [0, EYE.up, 200])[1], EYE.horizon);
});

test("the sand has a colour at every hour, and changes gently by day", () => {
  let before = sandColours(6);
  for (let h = 6; h < 18.4; h += 0.05) {
    const now = sandColours(h);
    for (const [name, c] of Object.entries(now))
      c.forEach((v, i) => {
        assert.ok(v >= 0 && v <= 1);
        assert.ok(Math.abs(v - before[name as keyof typeof now][i]) < 0.03, `${name} jumps at ${h.toFixed(2)}`);
      });
    before = now;
  }
  assert.deepEqual(sandColours(23), sandColours(2));
});
