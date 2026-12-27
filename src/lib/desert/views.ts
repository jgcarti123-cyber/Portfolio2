// How each drawing on the home page looks at the desert: from where, and with which words standing in it.
import { EYE, LANDS, lay, REACH } from "./dunes";
import type { View } from "./sand";
import type { WordSpec } from "./words";

/** Below this the drawings take their phone layout. Matches the media query in desert.css. */
export const PHONE = 720;

type Seen = Pick<View, "eye" | "edge">;

/** How far the tallest crests stay below the top edge of the drawing, in px. */
const AIR = 14;

/** Where the ink of each word starts and ends in Host Grotesk, as parts of its size. */
export const SPAN = {
  "Home.": [0.056, 2.724],
  Shelf: [0.028, 2.084],
  Skills: [0.028, 2.032],
  Blog: [0.056, 1.838],
  "Convene.": [0.031, 3.896],
};
/** The margins of the column and where its second half starts: --m and --b in desert.css. */
const marginOf = (phone: boolean) => (phone ? 20 : 52);
const SECOND = 372;

/** The top of the page: the dunes reach right up to the name above them. */
export function heroView(W: number, H: number): Seen & { words: WordSpec[] } {
  const phone = W < PHONE;
  const k = phone ? Math.min(1.3, W / 390) : Math.min(1, W / 800);
  const F = phone ? Math.min(740, 300 + W * 0.56) : 740 * k;
  const margin = marginOf(phone);
  // The further words are smaller and stand higher up the sheet.
  const words = (
    [
      { text: "Home.", px: phone ? 58 : 88, z: 56, sink: phone ? 0.02 : 0.06, tone: 1 },
      { text: "Shelf", px: phone ? 29 : 45, z: phone ? 63 : 64, sink: 0.04, tone: 0.86 },
      { text: "Skills", px: phone ? 25 : 38, z: phone ? 68 : 70, sink: 0.04, tone: 0.82 },
      { text: "Blog", px: phone ? 21 : 32, z: phone ? 73 : 76, sink: -0.2, tone: 0.78 },
    ] as const
  ).map((w) => ({ ...w, px: w.px * k }));
  const [home, shelf, skills, blog] = words.map(({ text, px }) => (SPAN[text][1] - SPAN[text][0]) * px);
  // They run from margin to margin with the same room between them. On a wide sheet Shelf starts the second column.
  const last = W - margin - blog;
  const second = margin + (phone ? home + (last - margin - home - shelf - skills) / 3 : SECOND);
  const third = second + shelf + (last - second - shelf - skills) / 2;
  const left = [margin, second, third, last];
  return {
    eye: { W, H, F, horizon: Math.round(REACH * F) + AIR, up: EYE },
    edge: phone ? 0 : 140,
    words: words.map((w, i) => ({ ...w, sx: left[i] - SPAN[w.text][0] * w.px })),
  };
}

/** The foot of the page. */
export function closeView(W: number, H: number): Seen & Pick<View, "field" | "bare"> & { words: WordSpec[] } {
  const phone = W < PHONE;
  const px = phone ? 58 : 78;
  return {
    field: lay(LANDS[4]),
    eye: { W, H, F: phone ? Math.min(740, 300 + W * 0.56) : 740, horizon: 128, up: EYE },
    edge: phone ? 0 : 140,
    bare: true,
    // It ends at the right margin.
    words: [
      {
        text: "Convene.",
        sx: W - marginOf(phone) - SPAN["Convene."][1] * px,
        px,
        z: phone ? 52 : 60,
        sink: 0.05,
        tone: 0.95,
      },
    ],
  };
}
