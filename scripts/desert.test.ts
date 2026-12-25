// The desert's hours: the colours, the opening hour, and the small copy of both that runs before the first paint.
// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { clockText, kochiHour, MORNING, NIGHT, openingHour, palette, sky, themeScript } from "../src/lib/desert/hours.ts";

/** The moment it is `hour` o'clock in Kochi. */
const at = (hour: number) => new Date(Date.UTC(2026, 11, 25) + Math.round(hour * 60) * 60_000 - 330 * 60_000);

/** Runs the head script in a pretend browser and reports what it did to <html>. */
function headScript(hour: number, { path = "/", cord = null as string | null, theme = null as string | null, device = false, blocked = false } = {}) {
  const set: Record<string, string> = {};
  const classes = new Set<string>();
  const root = {
    style: { setProperty: (k: string, v: string) => (set[k] = v) },
    classList: { add: (c: string) => classes.add(c) },
    setAttribute: (k: string) => (set[k] = "yes"),
  };
  const store = (value: string | null) => ({
    getItem: () => {
      if (blocked) throw new Error("storage is blocked");
      return value;
    },
  });
  class Then extends Date {
    constructor() {
      super(at(hour));
    }
  }
  new Function("document", "location", "sessionStorage", "localStorage", "matchMedia", "Date", themeScript)(
    { documentElement: root },
    { pathname: path },
    store(cord),
    store(theme),
    () => ({ matches: device }),
    Then,
  );
  return { set, dark: classes.has("dark") };
}

test("Kochi is five and a half hours ahead of UTC", () => {
  assert.equal(kochiHour(new Date("2026-12-25T00:00:00Z")), 5.5);
  assert.equal(kochiHour(new Date("2026-12-25T18:30:00Z")), 0);
  assert.equal(kochiHour(at(17.2)), 17.2);
});

test("clock text", () => {
  assert.equal(clockText(0), "12:00 AM");
  assert.equal(clockText(12), "12:00 PM");
  assert.equal(clockText(17.2), "5:12 PM");
  assert.equal(clockText(23.999), "12:00 AM");
});

test("paper is light by day and dark by night, and the sun agrees", () => {
  for (const h of [7, 9, 13, 17]) {
    assert.equal(palette(h).chalk, false);
    assert.equal(sky(h).day, true);
  }
  for (const h of [0, 3, 5, 19.5, 22, 23.99]) {
    assert.equal(palette(h).chalk, true);
    assert.equal(sky(h).day, false);
  }
});

test("every minute has valid colours and a light above the ground", () => {
  for (let m = 0; m < 1440; m++) {
    const p = palette(m / 60);
    for (const c of [p.paper, p.ink, p.accent]) assert.match(c, /^#[0-9a-f]{6}$/);
    assert.ok(sky(m / 60).L[1] > 0);
  }
});

test("the page opens on the real hour unless the cord says otherwise", () => {
  assert.equal(openingHour(null, 15), 15);
  assert.equal(openingHour("light", 15), 15);
  assert.equal(openingHour("dark", 15), NIGHT);
  assert.equal(openingHour("light", 23), MORNING);
  assert.equal(openingHour("dark", 23), 23);
});

test("the head script paints the same colours as the page, every minute of the day", () => {
  for (const cord of [null, "dark", "light"]) {
    for (let m = 0; m < 1440; m++) {
      const want = palette(openingHour(cord, m / 60));
      const { set, dark } = headScript(m / 60, { cord });
      assert.deepEqual(
        [set["--paper"], set["--pencil"], set["--ember"], dark, set["data-desert"]],
        [want.paper, want.ink, want.accent, want.chalk, "yes"],
        `cord ${cord}, minute ${m}`,
      );
    }
  }
});

test("the head script still works when storage is blocked", () => {
  assert.equal(headScript(13, { blocked: true }).set["--paper"], palette(13).paper);
});

test("other pages keep their own rule", () => {
  const other = (hour: number, o = {}) => headScript(hour, { path: "/shelf", ...o });
  assert.equal(other(13).dark, false);
  assert.equal(other(21).dark, true);
  assert.equal(other(13, { device: true }).dark, true);
  assert.equal(other(21, { theme: "light" }).dark, false);
  assert.equal(other(13, { theme: "dark" }).dark, true);
  assert.deepEqual(other(13).set, {});
});
