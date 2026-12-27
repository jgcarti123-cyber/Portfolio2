// How a coin falls: faster and faster, then the smallest of bounces.
// (No imports, so the tests can load this file on its own.)

/** Pull, in board gaps per second squared. */
const PULL = 62;
/** How much of its speed it keeps when it lands. More than this and it is seen to leave its hole again. */
const SPRING = 0.07;

export type Fall = { gone: number; landed: boolean; done: boolean };

/** How far a coin has fallen after `seconds`, on its way down `distance` (in gaps). */
export function fall(distance: number, seconds: number): Fall {
  const lands = Math.sqrt((2 * distance) / PULL);
  if (seconds < lands) return { gone: (PULL * Math.max(0, seconds) ** 2) / 2, landed: false, done: false };
  const up = PULL * lands * SPRING;
  const t = seconds - lands;
  if (t >= (2 * up) / PULL) return { gone: distance, landed: true, done: true };
  return { gone: distance - (up * t - (PULL * t * t) / 2), landed: true, done: false };
}

/** What changed between two boards: the cells that were filled, or that it was cleared. */
export function changes(before: readonly number[], after: readonly number[]): { added: number[]; cleared: boolean } {
  const added: number[] = [];
  let cleared = false;
  after.forEach((v, i) => {
    if (v && !before[i]) added.push(i);
    else if (v !== before[i]) cleared = true;
  });
  return { added, cleared };
}
