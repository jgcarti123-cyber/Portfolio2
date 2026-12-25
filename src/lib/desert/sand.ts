// Lays the desert down in pastel with the graphics card. The land is drawn once and kept as a picture, so while the
// dunes stand still only the few grains blowing off them have to be drawn.
import type { Eye, Field } from "./dunes";
import { SIZE } from "./dunes";
import { sky } from "./hours";
import { rng } from "./math";
import { sandColours } from "./pastel";
import { COPY_FRAGMENT, GRAIN_FRAGMENT, GRAIN_VERTEX, HAZE_FRAGMENT, LAND_FRAGMENT, LAND_VERTEX, QUAD_VERTEX } from "./shaders";
import type { Words } from "./words";

export type View = {
  field: Field;
  eye: Eye;
  hour: number;
  /** How far the ground's own swells have drifted. */
  drift?: number;
  /** Only the sand, with no dust over the horizon: for the drawings further down the page. */
  bare?: boolean;
  /** How wide the crumbling edge at each side is; 0 lets the drawing run off the sheet. */
  edge: number;
  /** How hard the wind blows sheets of sand over the ground, 0 to 1. */
  gust?: number;
  clock?: number;
  words?: Words;
};

const COLS = 280;
const ROWS = 360;
const GRAINS = 14000;

type Program = { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

export class Sand {
  /** Null where there is no graphics card to speak of; the page then shows a picture instead. */
  static on(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
    if (!gl) return null;
    try {
      return new Sand(canvas, gl);
    } catch (e) {
      console.error("The desert could not be drawn:", e);
      return null;
    }
  }

  private land: Program;
  private haze: Program;
  private copy: Program;
  private grains: Program;
  private sheet: { vao: WebGLVertexArrayObject; count: number };
  private quad: WebGLVertexArrayObject;
  private dust: WebGLVertexArrayObject;
  private frame: WebGLFramebuffer;
  private picture: WebGLTexture | null = null;
  private depth: WebGLTexture | null = null;
  private mask: WebGLTexture;
  private masked: Words | null = null;
  private view: View | null = null;
  private scale = 1;
  private size = "";

  private constructor(
    readonly canvas: HTMLCanvasElement,
    private gl: WebGL2RenderingContext,
  ) {
    this.land = this.program(LAND_VERTEX, LAND_FRAGMENT);
    this.haze = this.program(QUAD_VERTEX, HAZE_FRAGMENT);
    this.copy = this.program(QUAD_VERTEX, COPY_FRAGMENT);
    this.grains = this.program(GRAIN_VERTEX, GRAIN_FRAGMENT);

    const points = new Float32Array(COLS * ROWS * 2);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) points.set([x / (COLS - 1), y / (ROWS - 1)], (y * COLS + x) * 2);
    const corners = new Uint32Array((COLS - 1) * (ROWS - 1) * 6);
    for (let y = 0, k = 0; y < ROWS - 1; y++)
      for (let x = 0; x < COLS - 1; x++, k += 6) {
        const a = y * COLS + x;
        corners.set([a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS], k);
      }
    this.sheet = { vao: this.points(points, 2, corners), count: corners.length };
    this.quad = this.points(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2);
    const R = rng(7);
    this.dust = this.points(Float32Array.from({ length: GRAINS * 4 }, R), 4);
    this.frame = gl.createFramebuffer()!;
    this.mask = this.texture(gl.LINEAR);
  }

  get lost() {
    return this.gl.isContextLost();
  }

  private program(vertex: string, fragment: string): Program {
    const { gl } = this;
    const p = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s));
      throw new Error([gl.getProgramInfoLog(p), ...logs].filter(Boolean).join("\n"));
    }
    const known = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
      return known.get(name)!;
    };
    return { p, at };
  }

  private points(data: Float32Array<ArrayBuffer>, size: number, corners?: Uint32Array<ArrayBuffer>) {
    const { gl } = this;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    if (corners) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    }
    gl.bindVertexArray(null);
    return vao;
  }

  private texture(filter: number) {
    const { gl } = this;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** Fits the canvas, and the kept picture of the land, to a size in px. */
  private fit(w: number, h: number) {
    if (this.size === `${w}x${h}`) return;
    this.size = `${w}x${h}`;
    const { gl, canvas } = this;
    canvas.width = w;
    canvas.height = h;
    gl.deleteTexture(this.picture);
    gl.deleteTexture(this.depth);
    this.picture = this.texture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    this.depth = this.texture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.picture, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
  }

  /** Everything the shaders ask for by name; a program takes what it knows. */
  private use({ p, at }: Program, v: View, gust: number, clock: number) {
    const { gl } = this;
    gl.useProgram(p);
    const light = sky(v.hour);
    let count = 0;
    for (let i = 0; i < v.field.length; i += SIZE) if (v.field[i + 4] > 0.05) count++;
    // Dunes that have sunk away are left out, so nothing is spent on them.
    const field = new Float32Array(count * SIZE);
    for (let i = 0, k = 0; i < v.field.length; i += SIZE)
      if (v.field[i + 4] > 0.05) field.set(v.field.subarray(i, i + SIZE), SIZE * k++);
    if (count) gl.uniform4fv(at("uDunes"), field);
    gl.uniform1i(at("uCount"), count);
    gl.uniform1f(at("uDrift"), v.drift ?? 0);
    gl.uniform2f(at("uSize"), v.eye.W, v.eye.H);
    gl.uniform3f(at("uEye"), v.eye.F, v.eye.horizon, v.eye.up);
    gl.uniform3fv(at("uLight"), light.L);
    gl.uniform3fv(at("uLow"), light.V);
    gl.uniform1f(at("uScale"), this.scale);
    gl.uniform1f(at("uEdge"), v.edge);
    gl.uniform1f(at("uBare"), v.bare ? 1 : 0);
    gl.uniform1f(at("uGust"), gust);
    gl.uniform1f(at("uClock"), clock);
    for (const [name, value] of Object.entries(sandColours(v.hour)))
      gl.uniform3fv(at(`u${name[0].toUpperCase()}${name.slice(1)}`), value);
  }

  /** Draws the land and keeps it, at `scale` pixels to a px. */
  lay(v: View, scale: number) {
    const { gl } = this;
    this.fit(Math.round(v.eye.W * scale), Math.round(v.eye.H * scale));
    this.scale = scale;
    this.view = v;
    if (v.words && this.masked !== v.words) {
      gl.bindTexture(gl.TEXTURE_2D, this.mask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v.words.mask());
      this.masked = v.words;
    }
    const gust = v.gust ?? 0;
    const clock = v.clock ?? 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.DEPTH_TEST);
    this.use(this.haze, v, gust, clock);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.DEPTH_TEST);
    this.use(this.land, v, gust, clock);
    const words = v.words?.stand(v.drift ?? 0) ?? [];
    gl.uniform1i(this.land.at("uWords"), words.length);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.mask);
    gl.uniform1i(this.land.at("uMask"), 0);
    if (words.length) {
      gl.uniform4fv(this.land.at("uWord"), words.flatMap((w) => [w.x0, w.x1, w.y0, w.size * 0.95]));
      gl.uniform2fv(this.land.at("uWordAt"), words.flatMap((w) => [w.z, w.share]));
    }
    gl.bindVertexArray(this.sheet.vao);
    gl.drawElements(gl.TRIANGLES, this.sheet.count, gl.UNSIGNED_INT, 0);
  }

  /** Puts the land on the screen, with sand blowing off the crests in front of it. */
  show(gust: number, clock: number) {
    const { gl, view } = this;
    if (!view) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(this.copy.p);
    gl.bindTexture(gl.TEXTURE_2D, this.picture);
    gl.uniform1i(this.copy.at("uPicture"), 0);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    this.use(this.grains, view, gust, clock);
    gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.uniform1i(this.grains.at("uDepth"), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.dust);
    // Fewer on a narrow sheet, so the air is no thicker there.
    gl.drawArrays(gl.POINTS, 0, Math.round(GRAINS * Math.min(1, view.eye.W / 800)));
  }

  /** Browsers only allow a page so many of these. */
  leave() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
