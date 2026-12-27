// There is one light: the drawings and the page have to agree on it, and nothing may bring back a dark one.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { css, EMBER, hex, INK, LIGHT, PAPER } from "../src/lib/desert/light.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the page is set in the colours the drawings are made with", () => {
  const sheet = read("src/app/desert.css");
  for (const [name, colour] of Object.entries({ paper: PAPER, pencil: INK, ember: EMBER }))
    assert.equal(sheet.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))?.[1], colour);
  assert.equal(PAPER, "#ffffff");
});

test("colours are read and written alike", () => {
  assert.deepEqual(
    hex("#ff0080").map((v) => Math.round(v * 255)),
    [255, 0, 128],
  );
  assert.equal(css(hex("#2344dd"), 0.5), "rgba(35,68,221,0.5)");
  for (const c of Object.values(LIGHT.sand)) for (const v of c) assert.ok(v >= 0 && v <= 1);
});

test("the light comes from above, on the left", () => {
  for (const [x, y, z] of [LIGHT.sun, LIGHT.low]) {
    assert.ok(x < 0 && y > 0.5);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
  }
});

test("no page has a dark side", () => {
  const files = globSync("src/**/*.{ts,tsx,css}", { cwd: new URL("..", import.meta.url).pathname });
  assert.ok(files.length > 50);
  for (const f of files)
    assert.doesNotMatch(read(f), /\bdark:|\.dark\b|prefers-color-scheme|classList\.\w+\("dark"/, f);
});
