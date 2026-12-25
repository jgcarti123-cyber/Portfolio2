// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { toWeekYear, weekText } from "../src/lib/weeks.ts";

/** `n` days in a row from a date, each with the count `of` gives it. */
const days = (from: string, n: number, of: (i: number) => number) =>
  Array.from({ length: n }, (_, i) => ({
    date: new Date(Date.parse(`${from}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10),
    count: of(i),
  }));

test("nothing to draw without a single contribution", () => {
  assert.equal(toWeekYear([]), null);
  assert.equal(toWeekYear(days("2026-01-01", 40, () => 0)), null);
});

test("starts at the first contribution and breaks on Sundays", () => {
  // 14 April 2026 is a Tuesday.
  const y = toWeekYear(days("2026-04-01", 30, (i) => (i < 13 ? 0 : 1)))!;
  assert.deepEqual(y.weeks[0], { from: "2026-04-14", to: "2026-04-18", count: 5 });
  assert.deepEqual(y.weeks[1], { from: "2026-04-19", to: "2026-04-25", count: 7 });
  assert.equal(y.total, 17);
  assert.equal(y.since, "since April");
});

test("quiet weeks still take their place", () => {
  const y = toWeekYear(days("2026-04-12", 28, (i) => (i < 7 || i > 20 ? 2 : 0)))!;
  assert.deepEqual(y.weeks.map((w) => w.count), [14, 0, 0, 14]);
});

test("months sit over the week that reaches into them", () => {
  const y = toWeekYear(days("2026-04-12", 40, () => 1))!;
  assert.deepEqual(y.months, [
    { label: "Apr", week: 0 },
    { label: "May", week: 2 },
  ]);
});

test("a long history shows only the last year", () => {
  const y = toWeekYear(days("2024-01-07", 800, () => 1))!;
  assert.equal(y.weeks.length, 53);
  assert.equal(y.since, "in the last year");
  assert.equal(y.total, y.weeks.reduce((n, w) => n + w.count, 0));
});

test("weeks in words", () => {
  assert.equal(weekText({ from: "2026-08-09", to: "2026-08-15", count: 0 }), "Aug 9 to 15");
  assert.equal(weekText({ from: "2026-08-30", to: "2026-09-05", count: 0 }), "Aug 30 to Sep 5");
  assert.equal(weekText({ from: "2026-12-25", to: "2026-12-25", count: 0 }), "Dec 25");
});
