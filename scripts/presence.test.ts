import assert from "node:assert/strict";
import { test } from "node:test";
import { focusAt, isHere, join, nearest, part, visit, type Span } from "../src/lib/desert/presence.ts";

test("the reader looks near the top of the first screen, the middle of the next ones and the foot of the last", () => {
  const [tall, room] = [900, 4000];
  assert.ok(focusAt(0, room, tall) < tall * 0.3);
  assert.equal(focusAt(2000, room, tall), tall * 0.52);
  assert.ok(focusAt(room, room, tall) > tall * 0.8);
  // Scrolling down never makes the reader look further up the page.
  for (let y = 1, last = focusAt(0, room, tall); y <= room; y++) {
    const at = focusAt(y, room, tall) + y;
    assert.ok(at >= last);
    last = at;
  }
});

test("they go where the reader is, but not back and forth between neighbours", () => {
  const spans: Span[] = [[-300, 200], [200, 500], [500, 900]];
  assert.equal(nearest(spans, 100, 900, -1), 0);
  assert.equal(nearest(spans, 300, 900, -1), 1);
  assert.equal(nearest(spans, 520, 900, 1), 1, "stays when the next is hardly nearer");
  assert.equal(nearest(spans, 600, 900, 1), 2);
  assert.equal(nearest([null, [880, 1300], [-500, -10]], 450, 900, -1), -1, "nowhere, when nothing can be seen");
});

test("there is never more than one of them", () => {
  let scroll = 0;
  const room = 2400;
  Object.assign(globalThis, {
    window: { innerHeight: 800, get scrollY() { return scroll; } },
    document: { documentElement: { scrollHeight: 800 + room } },
  });
  const guests = Array.from({ length: 8 }, (_, i) => join(`${i}`, () => [i * 400 - scroll, (i + 1) * 400 - scroll]));
  const met = new Set<string>();
  let away = 0;
  // Down the page, back up, and down again in leaps.
  for (let t = 16; t < 30_000; t += 16) {
    const s = t / 30_000;
    scroll = s < 0.4 ? (s / 0.4) * room : s < 0.7 ? ((0.7 - s) / 0.3) * room : (Math.floor(s * 40) % 5) * 600;
    visit(t);
    const seen = guests.filter((g) => g.shown > 0);
    assert.ok(seen.length <= 1, "one at a time");
    if (seen.length) [away] = [0, met.add(seen[0].name)];
    else away += 16;
    assert.ok(away < 100, "and never gone for long");
  }
  assert.equal(met.size, guests.length, "they get everywhere");
  const there = guests.find(isHere)!;
  part(there);
  assert.ok(!isHere(there));
});
