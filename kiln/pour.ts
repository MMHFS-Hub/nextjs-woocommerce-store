/**
 * Pours a glaze over a picture. The same scene was photographed in every glaze, so
 * behind the running edge the pots on the table have already changed their colour.
 */

const VERTEX = /* glsl */ `#version 300 es
in vec2 at;
out vec2 uv;
void main() {
  uv = at * .5 + .5;
  gl_Position = vec4(at, 0., 1.);
}`;

const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uBefore, uAfter;
/** Scale and place of the picture in the canvas, as object-fit does it. */
uniform vec4 uFit;
uniform vec3 uGlaze;
uniform float uTime, uWide;
in vec2 uv;
out vec4 colour;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f));
}

/** How far down the glaze has run at this place, as a part of the height. */
float edge(float x) {
  float slow = noise(x * 2.1 + 4.) * .16 + noise(x * 5.3) * .06;
  // Some drops hurry ahead of the others.
  float drops = 0.;
  for (int i = 0; i < 9; i++) {
    float n = float(i), at = (n + .2 + .6 * hash(n + 3.)) / 9. * uWide;
    float wide = .032 + .036 * hash(n + 9.);
    float d = (x - at) / wide;
    drops = max(drops, (.04 + .15 * pow(hash(n + 21.), 1.6)) * exp(-d * d * d * d * .35 - d * d * .4));
  }
  float t = uTime, fall = t * t * (1.9 - .9 * t);
  return fall * 1.26 - .14 * (1. - t) - slow * (1. - t * .6) + drops * smoothstep(0., .5, t);
}

vec2 fit(vec2 p) { return vec2(p.x, 1. - p.y) * uFit.xy + uFit.zw; }

void main() {
  float x = uv.x * uWide, y = 1. - uv.y;
  float d = edge(x) - y;
  float slope = (edge(x + .002) - edge(x - .002)) / .004;
  float near = d / sqrt(1. + slope * slope);
  vec3 before = texture(uBefore, fit(uv)).rgb;
  if (near < 0.) {
    // The thick lip throws a small shadow on the dry picture below it.
    colour = vec4(before * (1. - .42 * exp(near / .014)), 1.);
    return;
  }
  // A round lip in front, and long soft waves behind it.
  float lip = exp(-pow((near - .012) / .015, 2.));
  float tilt = (near - .012) * lip * 95.;
  float wave = (noise(x * 13. + 3.) - .5) * .28 * exp(-near * 5.);
  vec3 n = normalize(vec3(wave - slope * tilt * .22, -tilt * .9, 1.));
  vec3 after = texture(uAfter, fit(uv + n.xy * .012 * exp(-near * 7.))).rgb;
  float wet = exp(-near * 5.5) * (1. - smoothstep(.72, 1., uTime));
  float shade = .82 + .30 * dot(n, normalize(vec3(.45, .65, .6)));
  vec3 c = mix(after, uGlaze * shade, wet * .93);
  float shine = pow(max(dot(n, normalize(vec3(.32, .52, .8))), 0.), 70.) * lip
    + .32 * pow(max(dot(n, normalize(vec3(-.5, .22, .85))), 0.), 34.) * lip;
  c += vec3(1., .97, .9) * shine * .75;
  float soft = smoothstep(0., .0022, near);
  colour = vec4(mix(before * .58, c, soft), 1.);
}`;

export type Fit = { x: number; y: number };

export class Pour {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly textures: [WebGLTexture, WebGLTexture];
  private frame = 0;

  /** @throws when the browser has no WebGL */
  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false });
    if (!gl) throw new Error("No WebGL");
    this.gl = gl;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? "Shader");
    gl.useProgram(program);
    this.program = program;
    const corners = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const at = gl.getAttribLocation(program, "at");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.textures = [this.texture(), this.texture()];
    gl.uniform1i(this.place("uBefore"), 0);
    gl.uniform1i(this.place("uAfter"), 1);
  }

  private place(name: string) {
    return this.gl.getUniformLocation(this.program, name);
  }

  private texture() {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [name, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    return texture;
  }

  /**
   * @param glaze the wet glaze, as red, green and blue from 0 to 1
   * @param place object-position of the picture, from 0 to 1
   */
  run(
    before: HTMLImageElement,
    after: HTMLImageElement,
    glaze: [number, number, number],
    place: Fit,
    seconds = 1.5,
  ) {
    const { gl, canvas } = this;
    const box = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * density);
    canvas.height = Math.round(box.height * density);
    gl.viewport(0, 0, canvas.width, canvas.height);
    [before, after].forEach((image, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[i]);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
    });
    const wide = box.width / box.height;
    const own = after.naturalWidth / after.naturalHeight;
    const sx = Math.min(1, wide / own);
    const sy = Math.min(1, own / wide);
    gl.uniform4f(
      this.place("uFit"),
      sx,
      sy,
      (1 - sx) * place.x,
      (1 - sy) * place.y,
    );
    gl.uniform3f(this.place("uGlaze"), ...glaze);
    gl.uniform1f(this.place("uWide"), wide);
    const time = this.place("uTime");
    cancelAnimationFrame(this.frame);
    return new Promise<void>((done) => {
      const start = performance.now();
      const draw = (now: number) => {
        const t = Math.min(1, Math.max(0, now - start) / 1000 / seconds);
        gl.uniform1f(time, t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (t < 1) this.frame = requestAnimationFrame(draw);
        else done();
      };
      draw(start);
    });
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
