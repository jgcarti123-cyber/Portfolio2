import { LIGHT } from "./light";
import type { Sheet } from "./sketches";

/** Clears a canvas, sized to its box and the screen, and hands it over with the light to draw in. */
export function openSheet(cv: HTMLCanvasElement): Sheet | null {
  const { width: W, height: H } = cv.getBoundingClientRect();
  if (!W || !H) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const c = cv.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.lineCap = c.lineJoin = "round";
  return { c, W, H, ...LIGHT };
}
