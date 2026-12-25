// The camel in the market, with dinner on its back. It stands there for the Swiggy agent.
import { fall } from "./companion";
import { css } from "./pastel";
import type { Sheet } from "./sketches";

/** Its outline, 100 wide and 87 high, with its feet at 0. After an engraving in the Wellcome Collection. */
const OUTLINE =
  "M97.8 -78.3L98.5 -77.1L98.6 -75.8L98.2 -75L97.2 -74.3L95.6 -74L92.8 -74.1L89.6 -75L88.6 -74.3L88.6 -65.9L87.6 -61.9L87.7 -56.4L85.6 -51.8L85.4 -48.2L84.9 -47.1L83.7 -45.8L83.5 -43.5L83.1 -42.5L82.2 -41.8L79 -41.1L71.5 -41.3L69.7 -40.1L67.1 -37L67 -35.7L67.8 -32.8L68.7 -31.2L71 -28.7L71.3 -27.6L71.2 -26.5L70.3 -24.9L69.2 -23.8L63.1 -21L61.5 -19.8L60.4 -17.8L59.8 -14L59.9 -10.2L61.5 -6L62.3 -5L65.4 -3.4L66.2 -2.1L66 -1.2L64.1 -.8L59.8 -.8L57.9 -1.3L56.7 -2L56.4 -4L55.4 -6.6L56.2 -12.5L55.8 -15.8L55.3 -15.6L54.5 -13L53.3 -11.4L52.3 -11.3L51.5 -12.6L51.3 -15.2L51.6 -16.9L53.6 -20.8L55 -22.3L55.4 -23.3L55.2 -31.4L53.9 -38.5L51.8 -39.8L48.5 -40.6L42.5 -40.5L35.9 -41L32.1 -40.3L28.8 -39.3L23.5 -38.6L21.3 -36.8L20.4 -33.6L20.4 -30.6L22 -24.7L21.5 -17.3L23.2 -9.5L25.5 -5.3L31 -2.3L31.7 -1.1L31.5 -.1L30.3 0.3L23.5 0L20.8 -3.1L18.4 -16.7L17.6 -19.3L17.6 -22L16.4 -24.9L16.4 -31.2L14.5 -34.2L13.3 -35.1L12.4 -34.6L11 -32.8L9.6 -28.3L8.4 -19.8L7.6 -18.9L6.3 -18.7L5.8 -18.2L4.9 -13.4L5.2 -8.8L6.1 -5.7L7.2 -4.3L10.2 -3L10.6 -2.3L10.7 -1.4L10.2 -.9L9.3 -.8L4.4 -.9L3 -1.3L1.9 -2.3L1.4 -3.7L2.5 -9.7L2.5 -18.3L3.5 -22.4L3 -26.5L5.1 -33L5.6 -35.8L3.4 -52.2L3.7 -57.3L4.8 -61.6L8.4 -65.8L10.3 -66.6L14.2 -67.1L17.7 -68.5L20.2 -70.2L23.4 -70.7L24 -71.3L25.1 -73.6L27.5 -75.7L31.4 -77.1L33.8 -79.4L39.9 -79.6L41.1 -79.2L43.4 -77.4L45 -76.6L50 -76L53.7 -72.9L60.6 -71.5L63.8 -69.5L69.8 -63.8L70.9 -63.3L72.2 -63.3L73.8 -64.2L76.2 -69.6L76.2 -71.5L74.8 -75.5L74.8 -78.4L75.2 -79.7L76.6 -81.7L77.4 -84.2L78.2 -85.1L81.1 -85.8L84.8 -85.5L88.2 -82.8L95.1 -80.3ZM64.3 -28.7L63.3 -28.6L62.5 -27.3L62.6 -25.6L63.2 -24.7L64.4 -24.9L65.4 -26.4L65.3 -28Z";
const TALL = 87;
/** The bag, over the front of the hump. */
const BAG = [[41, -78.5], [60, -77], [58, -52], [39, -54.5]] as const;

/** Draws it in the middle of a sheet four times as wide as it is, which leaves room for its shadow on either side. */
export function camel(sheet: Sheet) {
  const { c, W, pal, sand } = sheet;
  const outline = new Path2D(OUTLINE);
  const u = W / 400;
  c.translate(W / 2 - 50 * u, (TALL + 2) * u);
  c.scale(u, u);

  // What is higher up throws its shadow further away. It is as broad as the camel is, however low the light.
  const { turn, long } = fall(sheet);
  const l = Math.min(1.5, long);
  const lean = l * Math.cos(turn);
  c.save();
  c.transform(1, 0, -lean, Math.max(0.2, -l * Math.sin(turn)), 0, 0);
  const fade = c.createLinearGradient(0, 0, 0, -TALL);
  fade.addColorStop(0, css(sand.violet, 0.9));
  fade.addColorStop(1, css(sand.violet, 0.4));
  c.fillStyle = fade;
  c.fill(outline, "evenodd");
  c.restore();

  c.fillStyle = css(sand.ink);
  c.fill(outline, "evenodd");
  c.fillStyle = pal.accent;
  c.beginPath();
  BAG.forEach(([x, y]) => c.lineTo(x, y));
  c.fill();
}
