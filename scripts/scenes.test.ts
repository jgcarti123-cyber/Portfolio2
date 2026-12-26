import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import type { Scene, Stage } from "../src/lib/desert/scene.ts";

// The scenes import each other the way the bundler reads them, without ".ts".
registerHooks({
  resolve: (name, context, next) => next(/^\.\/[a-z-]+$/.test(name) ? `${name}.ts` : name, context),
});
const { chase, roomAt, wayRound } = await import("../src/lib/desert/chase.ts");
const { climber } = await import("../src/lib/desert/climber.ts");
const { Dog } = await import("../src/lib/desert/dog.ts");
const { palette, sky } = await import("../src/lib/desert/hours.ts");
const { sandColours } = await import("../src/lib/desert/pastel.ts");
const { roofs } = await import("../src/lib/desert/roofs.ts");
const { CAT, pool } = await import("../src/lib/desert/way.ts");

const light = { pal: palette(21.4), sky: sky(21.4), sand: sandColours(21.4) };
const stage: Stage = { W: 800, H: 316, phone: false, lie: { px: 9.6, x: 400, y: 232 }, light };
const silent = () => {};

/** Plays on at 60 frames a second. */
function run(scene: Scene, seconds: number, each: () => void = silent) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    scene.step(1 / 60, stage);
    each();
  }
}
const numbers = (scene: Scene) => Object.values(scene.moving(stage)).flatMap(([, values]) => values);

test("the way round the water is dry, clear of the rocks and closed", () => {
  const way = wayRound();
  way.forEach(([x, z], i) => {
    const [a, b] = way[(i + 1) % way.length];
    assert.ok(pool(x, z) > 0.7, `wet at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    // Only the cat's stone stands so near the water that the dog has to brush past it.
    if (Math.abs(x - CAT[0]) > 3) assert.ok(roomAt(x, z) > -0.75, `in a rock at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(Math.hypot(a - x, b - z) < 0.3, `a gap at ${i}`);
  });
});

test("the dog stays whole, and its paws stay where they are put down", () => {
  const dog = new Dog(0.148, 0, 0);
  for (let t = 0; t < 30; t += 1 / 60) {
    const back = t % 8 > 4;
    if (Math.abs((t % 5) - 2) < 0.01) dog.jump(0.75, 3.7);
    dog.step(1 / 60, { x: back ? -99 : 99, z: 0, speed: t < 4 ? 1.2 : 8 }, [dog.x, 3, 2]);
    for (const [a, wa, b, wb] of dog.body().bones) {
      assert.ok([...a, ...b, wa, wb].every(Number.isFinite));
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.6, "a bone came loose");
      assert.ok(Math.min(a[1], b[1]) > -0.3, "it sank into the sand");
    }
    assert.ok(dog.v < 12);
  }
});

test("the dog and its light can be sent anywhere", () => {
  const scene = chase(silent);
  scene.arrive();
  for (const [x, z] of [
    [-90, 90],
    [0, 0],
    [23, -7],
    [26, 8],
    [-20, -8],
    [4, 8],
  ]) {
    scene.tap(x, z);
    run(scene, 9);
  }
  assert.ok(scene.awake());
});

test("whoever climbs the stair waits to be sent, gets there and comes back", () => {
  const notes: number[] = [];
  const scene = climber((n) => notes.push(n));
  const lamp = () => scene.moving(stage).uLamp[1];
  assert.equal(lamp()[3], 0, "nobody is there yet");
  scene.arrive();
  run(scene, 12);
  assert.ok(!scene.stirs(), "they stand still while they wait");
  assert.equal(notes.length, 0, "nothing is heard before a touch");
  const waits = lamp()[1];
  assert.ok(waits < 6);

  scene.tap(0, 0);
  let highest = 0;
  run(scene, 14, () => {
    highest = Math.max(highest, lamp()[1]);
    assert.ok(numbers(scene).every(Number.isFinite));
  });
  assert.ok(highest > 14, `they only got to ${highest}`);
  run(scene, 20);
  assert.ok(Math.abs(lamp()[1] - waits) < 0.5, "they are back on the third step");
  assert.ok(!scene.stirs());
});

test("every roof comes down on a stall, and after five times on its own", () => {
  const scene = roofs(silent);
  const at = () => scene.moving(stage)["uRoof[0]"][1].join();
  const home = at();
  scene.arrive();
  run(scene, 4);
  assert.equal(at(), home);
  for (let i = 1; i <= 5; i++) {
    scene.tap(0, 0);
    run(scene, 2);
    scene.tap(0, 0);
    run(scene, 4);
    assert.ok(!scene.awake());
    assert.equal(at() === home, i === 5);
  }
});
