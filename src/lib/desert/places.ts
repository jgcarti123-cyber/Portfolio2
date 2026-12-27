// Draws the places between the projects, once for every hour they are seen at.
import { currentMoment } from "./clock";
import { points, programLater, QUAD, type Program } from "./gl";
import { palette, sky } from "./hours";
import { clamp, lerp } from "./math";
import { sandColours, type Rgb } from "./pastel";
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
/** The width the ready-made pictures were drawn at, and how the ground lies in them. */
const DRAWN = 800;
const DRAWN_LIE: Record<PlaceName, { px: number; y: number }> = {
  ...SHEETS,
  dial: { px: 9.6, y: 226 },
  market: { px: 9.8, y: 166 },
};

export function lieOf(name: PlaceName, W: number): Lie {
  const { phone, ...wide } = SHEETS[name];
  return { ...(W < PHONE ? phone : wide), x: W / 2 };
}

/** The same, on its canvas. */
export function sheetLie(name: PlaceName, W: number): Lie {
  const lie = lieOf(name, W);
  return { ...lie, y: lie.y + HEADROOM };
}

/** What moves in a place, by the name it has in the shader: how many numbers go together, and the numbers. */
export type Moving = Record<string, readonly [size: 1 | 2 | 4, values: readonly number[]]>;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => lerp(v, b[i], t)) as Rgb;

/** Plaster, water, leaves, cloth and spice in plain morning light. */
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
const EVENING = hex("#f28050");
/** At dusk the water has more of the sky in it than of its own colour. */
const EVENING_WATER = hex("#a07fa6");
const MOONLIGHT = hex("#334578");

function thingColours(hour: number): [string, Rgb][] {
  const night = palette(hour).chalk;
  const dusk = clamp((hour - 15.5) / 2.4);
  return Object.entries(THINGS).map(([name, colour]) => {
    const c = hex(colour);
    if (night) return [name, mix(c, MOONLIGHT, 0.36).map((v) => v * 0.95) as Rgb];
    return [name, name === "uWater" ? mix(c, EVENING_WATER, dusk * 0.85) : mix(c, EVENING, dusk * 0.28)];
  });
}

class Painter {
  readonly canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private quad: WebGLVertexArrayObject;
  private programs = new Map<PlaceName, Promise<Program>>();
  /** The ones that are ready to use. */
  readonly made = new Map<PlaceName, Program>();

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
      const made = programLater(this.gl, QUAD_VERTEX, placeShader(name)).then((p) => {
        this.made.set(name, p);
        return p;
      });
      this.programs.set(name, made);
    }
    return this.programs.get(name)!;
  }

  /** Draws a place and puts it on its sheet. */
  draw(cv: HTMLCanvasElement, name: PlaceName, { p, at }: Program, moving: Moving) {
    const { gl, canvas } = this;
    const { clientWidth: W, clientHeight: H } = cv;
    if (!W || !H) return;
    const { hour } = currentMoment();
    const scale = screenScale();
    const [w, h] = [Math.round(W * scale), Math.round(H * scale)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const { px, x, y } = sheetLie(name, W);
    const light = sky(hour);
    const { chalk, accent } = palette(hour);
    gl.useProgram(p);
    gl.uniform2f(at("uSize"), W, H);
    gl.uniform1f(at("uScale"), scale);
    gl.uniform1f(at("uPx"), px);
    gl.uniform2f(at("uAt"), x, y);
    gl.uniform1f(at("uEdge"), W < PHONE ? 26 : 110);
    gl.uniform1f(at("uNight"), chalk ? 1 : 0);
    gl.uniform3fv(at("uLight"), light.L);
    const sand = sandColours(hour);
    for (const [k, v] of Object.entries(sand)) gl.uniform3fv(at(`u${k[0].toUpperCase()}${k.slice(1)}`), v);
    for (const [k, v] of thingColours(hour)) gl.uniform3fv(at(k), v);
    // The sun lies on the water as far across as it stands in the sky. By night it is the two moons.
    gl.uniform3fv(at("uSun"), chalk ? sand.cream : hex(accent));
    gl.uniform4f(at("uDisc"), W * lerp(0.24, 0.72, clamp(light.d)), y + 2 * px, 1.35 * px, chalk ? 1 : 0);
    for (const [k, [size, values]] of Object.entries(moving)) gl[`uniform${size}fv`](at(k), values);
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

/** Draws a place on its sheet, in the light of the hour. */
export async function paintPlace(cv: HTMLCanvasElement, name: PlaceName, moving: () => Moving) {
  if (painter?.lost) painter = undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  try {
    if (painter === undefined) painter = new Painter();
    if (painter) {
      waiting = setTimeout(() => void showPlace(cv, name, () => waiting !== undefined), PATIENCE);
      const ready = await painter.ready(name);
      clearTimeout(waiting);
      waiting = undefined;
      painter.draw(cv, name, ready, moving());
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

/** Whether the graphics card has a place ready, so that things can move in it. */
export const canMove = (name: PlaceName) => !!painter && !painter.lost && painter.made.has(name);

/** Draws a place again at once, if it can be. */
export function repaintPlace(cv: HTMLCanvasElement, name: PlaceName, moving: Moving) {
  if (canMove(name)) painter!.draw(cv, name, painter!.made.get(name)!, moving);
}

/** Shows the ready-made picture of a place, if it is still `wanted` once it is there. */
async function showPlace(cv: HTMLCanvasElement, name: PlaceName, wanted: () => boolean) {
  const img = await pictureOf(name);
  const W = cv.clientWidth;
  if (!img || !W || !wanted()) return;
  const { px, y } = sheetLie(name, W);
  const drawn = DRAWN_LIE[name];
  const k = px / drawn.px;
  const w = DRAWN * k;
  open2d(cv).drawImage(img, (W - w) / 2, y - drawn.y * k, w, (img.height / img.width) * w);
}
