import assert from "node:assert/strict";
import { test } from "node:test";
import { base, crest, fieldAt, height, HILLS, LANDS, lay, MOST, project, SIZE, skyline, type Eye } from "../src/lib/desert/dunes.ts";
import { sandColours } from "../src/lib/desert/pastel.ts";
import { planRoute, reached, type Climb } from "../src/lib/desert/route.ts";

const EYE: Eye = { W: 800, H: 380, F: 740, horizon: 156, up: 14 };

test("every landscape has room for all its dunes, and stands in front of the reader", () => {
  for (const land of [...LANDS, ...HILLS.map((h) => h.dunes)]) {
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

for (const [name, W, tall, opts] of [
  ["desktop", 800, 196, { inset: 72, margin: 23, end: 1360 }],
  ["phone", 390, 156, { inset: 24, margin: 9, end: 1360 }],
] as const) {
  const climbs = HILLS.map(({ dunes, back }, i): Climb => {
    const top = i * 560;
    const eye = { W, H: tall, F: W > 700 ? 740 : 435, horizon: tall * 0.63, up: 11 };
    return { line: skyline(lay(dunes), eye).map(([x, y]) => [x, y + top]), back, top, bottom: top + tall };
  });
  const route = planRoute(climbs, W, opts);

  test(`the way goes over every dune without a gap (${name})`, () => {
    assert.equal(route.climbs.length, 3);
    route.places.forEach((p, i) => {
      assert.ok(p.x >= 0 && p.x <= W && Number.isFinite(p.y));
      if (i) assert.ok(Math.hypot(p.x - route.places[i - 1].x, p.y - route.places[i - 1].y) < 3);
    });
    route.climbs.forEach(([from, to], i) => {
      const ys = route.places.slice(from, to + 1).map((p) => p.y);
      const [a, b] = [route.places[from], route.places[to]];
      assert.ok(Math.min(...ys) < Math.min(a.y, b.y) - 15, "it goes up and comes down again");
      assert.equal(b.x < a.x, HILLS[i].back);
    });
  });

  test(`reading on always leads further along the way, to its end (${name})`, () => {
    let last = -1;
    for (let y = -300; y < 2000; y += 7) {
      const at = reached(route, y);
      assert.ok(at >= last);
      last = at;
    }
    assert.equal(reached(route, -300), 0);
    assert.equal(last, route.places.length - 1);
  });
}
