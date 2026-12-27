// Draws the places between the projects.
import { points, programLater, QUAD, type Program } from "./gl";
import { hex, LIGHT } from "./light";
import { placeShader } from "./places-shaders";
import { QUAD_VERTEX } from "./shaders";
import { open2d, pictureOf, screenScale } from "./stills";
import { PHONE } from "./views";
import type { Lie, PlaceName } from "./way";

/** Room above every place for what may rise out of it, in px. Matches .place canvas in desert.css. */
export const HEADROOM = 60;
/** Heights match .place in desert.css. `y` is how far down the sheet the middle of the ground is. */
const SHEETS: Record<PlaceName, { px: number; y: number; phone: { px: number; y: number } }> = {
  // The court and the market are as small beside their projects on a wide page as they are on a phone.
  dial: { px: 4.7, y: 114, phone: { px: 4.7, y: 114 } },
  oasis: { px: 9.6, y: 172, phone: { px: 6.4, y: 119 } },
  market: { px: 4.9, y: 96, phone: { px: 4.9, y: 96 } },
};
/** The width the ready-made pictures were drawn at. */
const DRAWN: Record<PlaceName, number> = { dial: 380, oasis: 800, market: 380 };

export function lieOf(name: PlaceName, W: number): Lie {
  const { phone, ...wide } = SHEETS[name];
  return { ...(W < PHONE ? phone : wide), x: W / 2 };
}

/** The same, on its canvas. */
export function sheetLie(name: PlaceName, W: number): Lie {
  const lie = lieOf(name, W);
  return { ...lie, y: lie.y + HEADROOM };
}

/** Plaster, water, leaves, cloth and spice. */
const THINGS = {
  uWall: "#eaa08c",
  uTrim: "#f3d3b0",
  uWater: "#7fb3b4",
  uLeaf: "#86a583",
  uTrunk: "#b98a78",
  uMustard: "#ecb45c",
  uTeal: "#79aeb0",
  uRosy: "#d98795",
  uSage: "#a3bb86",
};
class Painter {
  readonly canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private quad: WebGLVertexArrayObject;
  private programs = new Map<PlaceName, Promise<Program>>();

  constructor() {
    const gl = this.canvas.getContext("webgl2", { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    if (!gl) throw new Error("no graphics card");
    this.gl = gl;
    this.quad = points(gl, QUAD, 2);
  }

  get lost() {
    return this.gl.isContextLost();
  }

  /** Everything needed to draw a place, put together the first time it is asked for. */
  ready(name: PlaceName) {
    if (!this.programs.has(name)) {
      this.programs.set(name, programLater(this.gl, QUAD_VERTEX, placeShader(name)));
    }
    return this.programs.get(name)!;
  }

  /** Draws a place and puts it on its sheet. */
  draw(cv: HTMLCanvasElement, name: PlaceName, { p, at }: Program) {
    const { gl, canvas } = this;
    const { clientWidth: W, clientHeight: H } = cv;
    if (!W || !H) return;
    const scale = screenScale();
    const [w, h] = [Math.round(W * scale), Math.round(H * scale)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const { px, x, y } = sheetLie(name, W);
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
/** The ready-made picture stands in if a place takes longer than this to get ready the first time, in ms. */
const PATIENCE = 700;

/** Draws a place on its sheet. */
export async function paintPlace(cv: HTMLCanvasElement, name: PlaceName) {
  if (painter?.lost) painter = undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  try {
    if (painter === undefined) painter = new Painter();
    if (painter) {
      waiting = setTimeout(() => void showPlace(cv, name, () => waiting !== undefined), PATIENCE);
      const ready = await painter.ready(name);
      clearTimeout(waiting);
      waiting = undefined;
      painter.draw(cv, name, ready);
      return;
    }
  } catch (e) {
    clearTimeout(waiting);
    waiting = undefined;
    if (painter) console.error("A place could not be drawn:", e);
    painter = null;
  }
  await showPlace(cv, name, () => true);
}

/** Shows the ready-made picture of a place, if it is still `wanted` once it is there. */
async function showPlace(cv: HTMLCanvasElement, name: PlaceName, wanted: () => boolean) {
  const img = await pictureOf(name);
  const W = cv.clientWidth;
  if (!img || !W || !wanted()) return;
  const { px, y } = sheetLie(name, W);
  const drawn = sheetLie(name, DRAWN[name]);
  const k = px / drawn.px;
  const w = DRAWN[name] * k;
  open2d(cv).drawImage(img, (W - w) / 2, y - drawn.y * k, w, (img.height / img.width) * w);
}
