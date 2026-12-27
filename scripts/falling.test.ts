import assert from "node:assert/strict";
import { test } from "node:test";
import { changes, fall } from "../src/lib/desert/falling.ts";

test("a coin falls down only until it lands, then hardly bounces, and rests in its hole", () => {
  for (const distance of [1.2, 3, 6.1]) {
    let gone = 0;
    let bounce = 0;
    let t = 0;
    for (; t < 3; t += 1 / 120) {
      const f = fall(distance, t);
      assert.ok(f.gone <= distance + 1e-9, "never past its hole");
      if (!f.landed) assert.ok(f.gone >= gone, "never back up on the way down");
      else bounce = Math.max(bounce, distance - f.gone);
      gone = f.gone;
      if (f.done) break;
    }
    assert.equal(fall(distance, t).gone, distance);
    assert.ok(bounce > 0 && bounce < 0.04, `too small a bounce to be seen leaving its hole, not ${bounce}`);
    assert.ok(t < 0.75, `at rest in good time, not ${t}`);
  }
  assert.deepEqual(fall(4, -0.2), { gone: 0, landed: false, done: false });
});

test("what changed on a board: a move, two moves at once, and a cleared board", () => {
  const before = [0, 0, 1, 2];
  assert.deepEqual(changes(before, [0, 0, 1, 2]), { added: [], cleared: false });
  assert.deepEqual(changes(before, [0, 1, 1, 2]), { added: [1], cleared: false });
  assert.deepEqual(changes(before, [2, 1, 1, 2]), { added: [0, 1], cleared: false });
  assert.deepEqual(changes(before, [0, 0, 0, 0]), { added: [], cleared: true });
  // The bot opens the next game before the last one was seen to clear.
  assert.deepEqual(changes(before, [2, 0, 0, 0]), { added: [0], cleared: true });
});
