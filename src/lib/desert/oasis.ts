// Draws the oasis between the projects.
import { points, programLater, QUAD, type Program } from "./gl";
import { hex, LIGHT } from "./light";
import { OASIS_FRAGMENT } from "./oasis-shaders";
import { QUAD_VERTEX } from "./shaders";
import { open2d, pictureOf, screenScale } from "./stills";
import { PHONE } from "./views";
import type { Lie } from "./way";

/** Room above it for what may rise out of it, in px. Matches .oasis canvas in desert.css. */
export const HEADROOM = 60;
/** The width the ready-made picture was drawn at. */
const DRAWN = 800;

/** How it lies on its canvas. Goes with the heights of .oasis in desert.css. */
export const sheetLie = (W: number): Lie => ({
  ...(W < PHONE ? { px: 6.4, y: 119 + HEADROOM } : { px: 9.6, y: 172 + HEADROOM }),
  x: W / 2,
});

/** Stones, water, leaves and bark. */
const THINGS = { uWall: "#eaa08c", uWater: "#7fb3b4", uLeaf: "#86a583", uTrunk: "#b98a78" };

class Painter {
  readonly canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private quad: WebGLVertexArrayObject;
  /** Everything needed to draw it, being put together. */
  readonly ready: Promise<Program>;

  constructor() {
    const gl = this.canvas.getContext("webgl2", { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    if (!gl) throw new Error("no graphics card");
    this.gl = gl;
    this.quad = points(gl, QUAD, 2);
    this.ready = programLater(gl, QUAD_VERTEX, OASIS_FRAGMENT);
  }

  get lost() {
    return this.gl.isContextLost();
  }

  /** Draws the oasis and puts it on its sheet. */
  draw(cv: HTMLCanvasElement, { p, at }: Program) {
    const { gl, canvas } = this;
    const { clientWidth: W, clientHeight: H } = cv;
    if (!W || !H) return;
    const scale = screenScale();
    const [w, h] = [Math.round(W * scale), Math.round(H * scale)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const { px, x, y } = sheetLie(W);
    gl.useProgram(p);
    gl.uniform2f(at("uSize"), W, H);
    gl.uniform1f(at("uScale"), scale);
    gl.uniform1f(at("uPx"), px);
    gl.uniform2f(at("uAt"), x, y);
    gl.uniform1f(at("uEdge"), W < PHONE ? 26 : 110);
    gl.uniform3fv(at("uLight"), LIGHT.sun);
    for (const [k, v] of Object.entries(LIGHT.sand)) gl.uniform3fv(at(`u${k[0].toUpperCase()}${k.slice(1)}`), v);
    for (const [k, v] of Object.entries(THINGS)) gl.uniform3fv(at(k), hex(v));
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    open2d(cv).drawImage(canvas, 0, 0, W, H);
  }
}

let painter: Painter | null | undefined;
/** The ready-made picture stands in if this takes longer to get ready the first time, in ms. */
const PATIENCE = 700;

/** Draws the oasis on its sheet. */
export async function paintOasis(cv: HTMLCanvasElement) {
  if (painter?.lost) painter = undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  try {
    if (painter === undefined) painter = new Painter();
    if (painter) {
      waiting = setTimeout(() => void showOasis(cv, () => waiting !== undefined), PATIENCE);
      const ready = await painter.ready;
      clearTimeout(waiting);
      waiting = undefined;
      painter.draw(cv, ready);
      return;
    }
  } catch (e) {
    clearTimeout(waiting);
    waiting = undefined;
    if (painter) console.error("The oasis could not be drawn:", e);
    painter = null;
  }
  await showOasis(cv, () => true);
}

/** Shows the ready-made picture, if it is still `wanted` once it is there. */
async function showOasis(cv: HTMLCanvasElement, wanted: () => boolean) {
  const img = await pictureOf("oasis");
  const W = cv.clientWidth;
  if (!img || !W || !wanted()) return;
  const { px, y } = sheetLie(W);
  const drawn = sheetLie(DRAWN);
  const k = px / drawn.px;
  const w = DRAWN * k;
  open2d(cv).drawImage(img, (W - w) / 2, y - drawn.y * k, w, (img.height / img.width) * w);
}
