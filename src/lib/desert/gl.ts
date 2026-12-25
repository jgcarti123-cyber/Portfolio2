// What the drawings made by the graphics card have in common.

export type Program = { p: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

/** The corners of a sheet, drawn as one strip. The vertex shaders here take their points as "a". */
export const QUAD = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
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
  return p;
}

/** Waits for a program, and throws what the graphics card has to say if it doesn't work. */
function linked(gl: WebGL2RenderingContext, p: WebGLProgram): Program {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    const logs = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s));
    throw new Error([gl.getProgramInfoLog(p), ...logs].filter(Boolean).join("\n") || "a program did not link");
  }
  const known = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!known.has(name)) known.set(name, gl.getUniformLocation(p, name));
    return known.get(name)!;
  };
  return { p, at };
}

/** Puts a vertex and a fragment shader together. */
export const program = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => linked(gl, link(gl, vertex, fragment));

/** The same for a long shader, without holding up the page while it is put together (where the browser can do that). */
export async function programLater(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  const p = link(gl, vertex, fragment);
  while (aside && !gl.isContextLost() && !gl.getProgramParameter(p, aside.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
  return linked(gl, p);
}

/** Points for the vertex shader, `size` numbers each, and the corners of triangles if they share points. */
export function points(gl: WebGL2RenderingContext, data: Float32Array<ArrayBuffer>, size: number, corners?: Uint32Array<ArrayBuffer>) {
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
