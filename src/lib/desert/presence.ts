// Only one of them goes along with the reader. Every stretch they can turn up in is a guest here, and this works out
// which of those the reader is at: they leave one before they appear in the next. (No imports, so the tests can load this file on its own.)

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** The part of the window a drawing takes up, in px from its top. */
export type Span = readonly [top: number, bottom: number];
export type Guest = {
  name: string;
  span: () => Span | null;
  /** How clearly they can be seen there, 0 to 1. */
  shown: number;
};

/** How long they take to go and to come, in ms. */
const GOING = 320;
const COMING = 460;
/** They stay where they are unless the reader is this much nearer to somewhere else, in px. */
const LOYAL = 24;
/** Within this much of either end of the page the reader looks further up, or down, the window. */
const ENDS = 320;

/** How far down the window the reader is probably looking. `room` is how far the page can scroll in all. */
export const focusAt = (scroll: number, room: number, tall: number) =>
  tall * (0.52 - 0.26 * (1 - clamp(scroll / ENDS)) + 0.33 * (1 - clamp((room - scroll) / ENDS)));

/** Which span the reader is at, if enough of it can be seen. */
export function nearest(spans: (Span | null)[], focus: number, tall: number, now: number): number {
  let best = -1;
  let least = Infinity;
  spans.forEach((span, i) => {
    if (!span) return;
    const [top, bottom] = span;
    if (Math.min(bottom, tall) - Math.max(top, 0) < Math.min(70, (bottom - top) * 0.45)) return;
    const off = Math.max(top - focus, focus - bottom, 0) - (i === now ? LOYAL : 0);
    if (off < least) [best, least] = [i, off];
  });
  return best;
}

/** How far down the window the reader is at now. */
export const attention = () =>
  focusAt(window.scrollY, document.documentElement.scrollHeight - window.innerHeight, window.innerHeight);

const guests: Guest[] = [];
let here: Guest | null = null;
let last = 0;

export function join(name: string, span: () => Span | null): Guest {
  const guest = { name, span, shown: 0 };
  guests.push(guest);
  return guest;
}

export function part(guest: Guest) {
  guests.splice(guests.indexOf(guest), 1);
  if (here === guest) here = null;
}

/** Brings everything up to date for the frame at `now`. Whoever draws first does it for all. */
export function visit(now: number) {
  if (now === last) return;
  const dt = Math.min(60, Math.max(0, now - last));
  last = now;
  const at = nearest(guests.map((g) => g.span()), attention(), window.innerHeight, here ? guests.indexOf(here) : -1);
  here = guests[at] ?? null;
  for (const g of guests) if (g !== here) g.shown = Math.max(0, g.shown - dt / GOING);
  if (here && guests.every((g) => g === here || g.shown === 0)) here.shown = Math.min(1, here.shown + dt / COMING);
}

/** The span of an element in the window, while it is shown. */
export const spanOf = (el: Element) => (): Span | null => {
  const { top, bottom } = el.getBoundingClientRect();
  return bottom > top ? [top, bottom] : null;
};

export const isHere = (guest: Guest) => here === guest;
