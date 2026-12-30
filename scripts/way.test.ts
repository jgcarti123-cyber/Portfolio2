import assert from "node:assert/strict";
import { test } from "node:test";
import { CAT, DOG, farShore, pool } from "../src/lib/desert/way.ts";

test("the dog and the cat keep their feet dry", () => {
  for (const [x, y, z] of [DOG, CAT]) assert.ok(y >= 0 && pool(x, z) > 0.1, `wet feet at ${x.toFixed(1)}`);
  assert.ok(Math.abs(pool(0, farShore(0)!)) < 0.01);
  assert.equal(farShore(60), null);
});
