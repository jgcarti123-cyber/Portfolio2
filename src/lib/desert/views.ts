// From where the drawings of the desert look at it.
import { crest, EYE } from "./dunes";
import { between, CLOSE, fitted, type Land, LOW } from "./lands";
import type { View } from "./sand";

/** Below this the drawings take their phone layout. Matches the media query in desert.css. */
export const PHONE = 720;

type Seen = Pick<View, "eye" | "edge">;

/** From where a sheet of this size is seen, with this much of it under the horizon. */
function seen(W: number, H: number, below: number): Seen {
  const phone = W < PHONE;
  const F = phone ? Math.min(740, 300 + W * 0.56) : 740 * Math.min(1, W / 800);
  return { eye: { W, H, F, horizon: H - below, up: EYE }, edge: phone ? 0 : 140 };
}

/** The top of the page: the dunes reach right up to the name above them. */
export const heroView = (W: number, H: number): Seen => seen(W, H, W < PHONE ? 136 : 140);

/** A land that stands still, fitted to where it is seen from. */
function still(land: Land, view: Seen): View {
  const fit = fitted(land, view.eye);
  return { ...between(fit, fit, 0), ...view };
}

/** The foot of the page. */
export const closeView = (W: number, H: number) => still(CLOSE, seen(W, H, 160));

/** The way down to its last word, along the crest of the dune. A phone sees less of that dune. */
export const closeWay = (W: number) => crest(CLOSE.dunes[0], W < PHONE ? -0.34 : -0.2, -0.8);

/** The low dunes at the top of the other pages. */
export type LowPage = keyof typeof LOW;
export const lowView = (page: LowPage, W: number, H: number) => still(LOW[page], seen(W, H, 108));
