// The drawings further down the page, which only change with the hour. They share one painter, off the page, and keep
// a copy of what it makes.
import { currentMoment } from "./clock";
import { palette } from "./hours";
import { Sand, type View } from "./sand";

/** Pictures of the desert for browsers that can't draw it, by day and by night (public/desert/still-*.webp). */
export type Still = "dunes" | "dial" | "oasis" | "market" | "close";

let painter: Sand | null | undefined;

export const screenScale = () => Math.min(2, window.devicePixelRatio || 1);

/** Clears a canvas and hands it over at the size of its box, in px. */
export function open2d(cv: HTMLCanvasElement) {
  const { clientWidth: W, clientHeight: H } = cv;
  const scale = screenScale();
  const [w, h] = [Math.round(W * scale), Math.round(H * scale)];
  if (cv.width !== w || cv.height !== h) [cv.width, cv.height] = [w, h];
  const c = cv.getContext("2d")!;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.globalAlpha = 1;
  c.clearRect(0, 0, W, H);
  c.lineCap = c.lineJoin = "round";
  return c;
}

/** The ready-made picture for the light the page is in, once it is there. */
export async function pictureOf(name: Still) {
  const img = new Image();
  img.src = `/desert/still-${name}-${palette(currentMoment().hour).chalk ? "night" : "day"}.webp`;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

/** Shows the ready-made picture, filling the height and cut evenly at the sides. */
export async function showPicture(cv: HTMLCanvasElement, name: Still) {
  const img = await pictureOf(name);
  if (!img || !cv.getContext("2d")) return;
  const c = open2d(cv);
  const { clientWidth: W, clientHeight: H } = cv;
  const w = (img.width / img.height) * H;
  c.drawImage(img, (W - w) / 2, 0, w, H);
}

/** Draws a piece of desert into an ordinary canvas. Returns the canvas to draw on, over the sand. */
export async function paintStill(cv: HTMLCanvasElement, name: Still, view: Omit<View, "hour">) {
  if (painter?.lost) painter = undefined;
  if (painter === undefined) painter = Sand.on(document.createElement("canvas"));
  if (!painter) await showPicture(cv, name);
  else {
    painter.lay({ ...view, hour: currentMoment().hour }, screenScale());
    painter.show(0.1, 3.3);
    open2d(cv).drawImage(painter.canvas, 0, 0, cv.clientWidth, cv.clientHeight);
  }
  return cv.getContext("2d")!;
}
