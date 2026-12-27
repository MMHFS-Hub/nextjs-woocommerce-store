/**
 * What fire does to a glaze, worked out for every point of a pot's skin.
 * The photos of the shop are made with the same numbers, so every drop and every
 * iron spot of a piece in 3D is where it is in its photo.
 */

/** Noise from whole numbers: the same on every graphics card. */
export const NOISE = /* glsl */ `
uint mixUp(ivec3 p, uint s) {
  uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u + uint(p.z) * 2147483647u + s * 1274126177u;
  h = (h ^ (h >> 13)) * 1274126177u;
  h ^= h >> 16;
  h *= 2246822519u;
  return h ^ (h >> 13);
}
float part(uint h) { return float(h & 0xffffffu) / 16777216.; }
const vec3 WAYS[16] = vec3[16](
  vec3(1, 1, 0), vec3(-1, 1, 0), vec3(1, -1, 0), vec3(-1, -1, 0), vec3(1, 0, 1), vec3(-1, 0, 1), vec3(1, 0, -1), vec3(-1, 0, -1),
  vec3(0, 1, 1), vec3(0, -1, 1), vec3(0, 1, -1), vec3(0, -1, -1), vec3(1, 1, 0), vec3(-1, 1, 0), vec3(0, -1, 1), vec3(0, -1, -1));
float corner(ivec3 i, vec3 f, ivec3 d, uint s) { return dot(WAYS[mixUp(i + d, s) & 15u], f - vec3(d)); }
float hills(vec3 p, uint s) {
  vec3 l = floor(p), f = p - l;
  ivec3 i = ivec3(l);
  vec3 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(
    mix(mix(corner(i, f, ivec3(0, 0, 0), s), corner(i, f, ivec3(1, 0, 0), s), u.x), mix(corner(i, f, ivec3(0, 1, 0), s), corner(i, f, ivec3(1, 1, 0), s), u.x), u.y),
    mix(mix(corner(i, f, ivec3(0, 0, 1), s), corner(i, f, ivec3(1, 0, 1), s), u.x), mix(corner(i, f, ivec3(0, 1, 1), s), corner(i, f, ivec3(1, 1, 1), s), u.x), u.y), u.z);
}
float clouds(vec3 p, int layers, uint s) {
  float a = .5, r = 0.;
  for (int i = 0; i < layers; i++) {
    r += a * hills(p, s + uint(i) * 17u);
    p = p * 2.03 + vec3(3.1, 1.7, 5.3);
    a *= .5;
  }
  return r;
}
`;

export const SKIN_VERTEX = /* glsl */ `
out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Paints one skin: colour as it is seen, and height in millimetres. */
export const SKIN = (many: number, path: number) => /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;
${NOISE}
const float TURN = 6.2831853;
uniform sampler2DArray uShape, uSkin;
uniform sampler2D uLine;
uniform int uPot;
uniform float uIsHandle, uTallest, uWay, uDipAt, uFootAt, uRuns, uPowder;
uniform uint uSeed;
/** Two glazes: colour, where it is thin, where it is thick, and its iron spots. */
uniform vec3 uBase[2], uThin[2], uThick[2], uSpot[2];
/** How many spots, how much it runs, how cloudy it is. */
uniform vec3 uKind[2];
in vec2 vUv;
out vec4 result;

float falling(float a, float b, float x) { return clamp((x - a) / (b - a), 0., 1.); }
float soft(float a, float b, float x) { float t = falling(a, b, x); return t * t * (3. - 2. * t); }
float bump(float x) { return exp(-x * x); }

/** Iron in the clay melts through the glaze. The spots run down a little. */
float spots(vec3 p, float size, float amount, float low, float high, uint s, out float ring) {
  vec3 q = p / size;
  ivec3 i = ivec3(floor(q));
  float most = 0.;
  ring = 0.;
  for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int c = -1; c < 2; c++) {
    ivec3 cell = i + ivec3(a, b, c);
    if (part(mixUp(cell, s)) > amount) continue;
    vec3 at = vec3(cell) + vec3(part(mixUp(cell, s + 91u)), part(mixUp(cell, s + 177u)), part(mixUp(cell, s + 263u)));
    vec3 d = q - at;
    if (d.y < 0.) d.y *= .72;
    float h = part(mixUp(cell, s + 377u)), r = (low + (high - low) * h * h * (.35 + .65 * h)) / size;
    float far = length(d) + .22 * r * hills(q * 3.1 / r * .3, s + 5u);
    most = max(most, 1. - soft(r * .55, r * 1.05, far));
    ring = max(ring, bump((far - r * 1.25) / (r * .5)));
  }
  return most;
}

struct Coat { vec3 colour; float height; };

Coat coat(int g, vec3 p, float t, float over, uint s) {
  vec3 kind = uKind[g];
  float cloud = clouds(p / vec3(46., 62., 46.), 4, s + 400u), middle = clouds(p / vec3(7., 9., 7.), 3, s + 500u), fine = clouds(p / vec3(1.6, 1.9, 1.6), 2, s + 600u);
  // Long runs, drawn out by its own weight.
  float runs = clouds(p / vec3(7.5, 120., 7.5), 3, s + 700u) * 1.1 + .45 * clouds(p / vec3(2.6, 80., 2.6), 2, s + 800u);
  t += .34 * cloud * kind.z + .10 * middle + runs * kind.y * (.22 + .42 * over);
  float thin = soft(.80, .12, t), thick = soft(1.12, 1.85, t);
  vec3 c = mix(mix(uBase[g], uThick[g], thick), uThin[g], thin);
  c *= 1. + .30 * cloud * kind.z + .10 * middle + .05 * fine;
  float ring, none, large = spots(p, 7., kind.x * .40, .26, 1.05, s + 900u, ring), small = spots(p, 2.6, kind.x * .46, .15, .42, s + 950u, none);
  float spot = max(large, small * .8);
  c = mix(c, uThin[g], .22 * ring * (1. - spot));
  c = mix(c, uSpot[g], spot * .88);
  float h = .020 * clouds(p / 6.5, 2, s + 1000u) + .0045 * clouds(p / 1.5, 2, s + 1100u) + .018 * large;
  return Coat(c, h);
}

vec3 light(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 screen(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }

void main() {
  float a = vUv.x * TURN, along = vUv.y * uWay, bend, inside, amp;
  vec3 p;
  if (uIsHandle > .5) {
    // The middle line of the handle, and a strap with soft edges round it.
    float x = vUv.y * float(textureSize(uLine, 0).x - 1), f = fract(x);
    int i = int(x), j = min(i + 1, textureSize(uLine, 0).x - 1);
    vec4 l = mix(texelFetch(uLine, ivec2(i, 0), 0), texelFetch(uLine, ivec2(j, 0), 0), f);
    vec2 size = mix(texelFetch(uLine, ivec2(i, 1), 0), texelFetch(uLine, ivec2(j, 1), 0), f).xy;
    float c = cos(a), s = sin(a);
    float off = size.y * sign(c) * pow(abs(c), .82) * (1. - .16 * bump(s / .42));
    p = vec3(l.xy + l.zw * off, size.x * sign(s) * pow(abs(s), .86));
    bend = .10 * pow(abs(s), 6.); inside = 0.; amp = 0.;
  } else {
    float x = vUv.y * ${path - 1}., f = fract(x);
    int i = min(int(x), ${path - 2});
    vec4 shape = mix(texelFetch(uShape, ivec3(i, 0, uPot), 0), texelFetch(uShape, ivec3(i + 1, 0, uPot), 0), f);
    vec4 skin = mix(texelFetch(uSkin, ivec3(i, 0, uPot), 0), texelFetch(uSkin, ivec3(i + 1, 0, uPot), 0), f);
    p = vec3(shape.x * cos(a), shape.y, shape.x * sin(a));
    bend = skin.y; inside = step(.5, skin.w);
    amp = uTallest < 40. ? inside * falling(6., 26., shape.x) * .8 : falling(14., 40., p.y) * mix(falling(uTallest - 3., uTallest - 23., p.y), 1., inside);
  }
  float r = length(p.xz), ca = cos(a), sa = sin(a);
  uint s = uSeed * 7919u + 13u;

  // Fingers rise while the wheel turns, so their groove is one long spiral.
  float wander = 2.2 * hills(vec3(ca * .9 + 4., sa * .9, along * .018), s + 1u);
  float deep = (.12 + 1.5 * soft(.05, .55, abs(hills(vec3(ca * .7, sa * .7 + 9., along * .022), s + 2u)) * 1.7)) * amp;
  float groove = sin(along * .44 + a + wander);
  float t = 1. - .11 * groove * deep - .95 * soft(.05, .34, bend) + .45 * soft(.012, .07, -bend) + .10 * hills(p / 30., s + 3u);

  float uneven = 2. * hills(vec3(ca * 1.3, sa * 1.3, 3.3), s + 4u) + 1.1 * hills(vec3(ca * 4.1, sa * 4.1, 8.3), s + 5u) + .5 * hills(vec3(ca * 13., sa * 13., 1.3), s + 6u);
  float d = inside > .5 ? 99. : p.y - uFootAt - uneven * .55;
  float roll = d < 14. && d > -1. ? exp(-(d - 1.1) * (d - 1.1) / 3.2) : 0.;
  Coat k = coat(0, p, t + .55 * roll, soft(.55, .05, p.y / uTallest) * (1. - inside), s);
  k.height += .26 * roll;

  if (uDipAt >= 0.) {
    // Some drops ran further than the others.
    float run = 0.;
    for (int q = 0; q < 9; q++) {
      float at = part(mixUp(ivec3(q, 1, int(uSeed)), s)) * TURN, wide = .075 + .085 * part(mixUp(ivec3(q, 2, int(uSeed)), s));
      float l = (1.5 + 11. * pow(part(mixUp(ivec3(q, 3, int(uSeed)), s)), 2.4)) * uRuns;
      float da = a - at;
      da = (da - TURN * round(da / TURN)) * r / 52.;
      float v = da * da / (wide * wide), e = l * exp(-v * v * .6 - v * .5);
      run = run + e - run * e / (run + e + 1e-3);
    }
    float edge = uDipAt + 5.2 * hills(vec3(ca * 1.7, sa * 1.7, 2.1), s + 7u) + 2.2 * hills(vec3(ca * 5.2, sa * 5.2, 6.1), s + 8u) + .7 * hills(vec3(ca * 17., sa * 17., 3.1), s + 9u) - run;
    float e = inside > .5 ? 99. : p.y - edge;
    float lip = e < 16. ? exp(-(e - 1.5) * (e - 1.5) / 3.4) : 0., on = soft(-.28, .32, e);
    Coat o = coat(1, p + vec3(300., 0., 70.), t + .18 + .75 * lip, soft(46., 0., e), s + 50u);
    // The two glazes melt into each other along the line.
    float melt = on * exp(-max(e, 0.) / 5.5) * (.30 + .5 * clamp(clouds(p / vec3(3.2, 16., 3.2), 3, s + 60u) + .5, 0., 1.)) * (1. - uPowder);
    float halo = (1. - on) * exp(-max(-e, 0.) / 1.3);
    k.colour = mix(k.colour * (1. - .30 * halo), mix(o.colour, k.colour, melt * .7), on);
    k.height = mix(k.height, o.height + .30 + .30 * lip, on);
  }

  // The bare foot: toasted clay, darker where the glaze ends.
  float bare = 1. - soft(-.22, .22, d);
  if (bare > 0.) {
    float none, grain = clouds(p / 5., 4, s + 70u), grit = hills(p / .55, s + 80u), dots = spots(p, 3.1, .30, .10, .5, s + 75u, none);
    vec3 c = mix(light(vec3(.70, .52, .375)), light(vec3(.79, .625, .475)), clamp(.5 + grain * 1.2, 0., 1.)) * (1. + .10 * grit);
    c = mix(c, light(vec3(.50, .285, .165)), .75 * exp(-max(-d, 0.) / 2.2));
    c = mix(c, light(vec3(.22, .14, .09)), dots * .8);
    k.colour = mix(k.colour, c, bare);
    k.height = mix(k.height, -.30 + .05 * grit + .05 * grain, bare);
  }
  k.height += .15 * groove * deep + .55 * hills(vec3(ca * .8 + 20., sa * .8, along * .008), s + 30u) * amp;
  result = vec4(screen(k.colour), k.height);
}`;
