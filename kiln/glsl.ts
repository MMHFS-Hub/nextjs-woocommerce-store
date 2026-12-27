import { PATH } from "@/lib/pot/path";

export const MANY = 5;
export const OUTER = 64;
/** Points of the middle line of a handle. */
export const HANDLE = 170;
export const AREA = 700;

/** Uniforms and functions that the pots, the table and the shadows share. */
const COMMON = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;
const int MANY = ${MANY};
const float PI = 3.14159265;

uniform int uCount;
/** Place on the table, how high it stands, and its widest radius. */
uniform vec4 uSpot[MANY];
uniform float uTall[MANY], uSpin[MANY];
/** The outer and the inner radius at 64 heights, one row for each pot. */
uniform sampler2D uOuter;
/** Low morning sun, a cool sky, and what the paper under the pots sends back. */
uniform vec3 uSun, uSunColour, uSky, uPaper;
/** Which pot has a handle, or -1, and the middle line of it. */
uniform int uHandle;
uniform sampler2D uLine;
/** The kiln: how hot the pot is, and how much of the daylight is gone. */
uniform float uHeat, uDark;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float hash3(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float layers(vec3 p) { return .55 * noise(p) + .28 * noise(p * 2.1 + 7.) + .17 * noise(p * 4.3 + 19.); }

vec2 wallAt(int pot, float t) {
  float x = clamp(t, 0., 1.) * ${OUTER - 1}., i = min(floor(x), ${OUTER - 2}.);
  return mix(texelFetch(uOuter, ivec2(int(i), pot), 0).rg, texelFetch(uOuter, ivec2(int(i) + 1, pot), 0).rg, x - i);
}

/** How much of the sun reaches a point. The edge of a shadow gets softer with the distance. */
float sunOn(vec3 from) {
  float free = 1.;
  vec2 d = uSun.xz;
  float a = dot(d, d);
  const int STEPS = 30;
  for (int k = 0; k < uCount; k++) {
    vec2 o = from.xz - uSpot[k].xy;
    float reach = uSpot[k].w + 3., b = dot(o, d), c = dot(o, o) - reach * reach, h = b * b - a * c;
    if (h <= 0.) continue;
    h = sqrt(h);
    float top = uSpot[k].z + uTall[k], t0 = max((-b - h) / a, 0.), t1 = min((-b + h) / a, (top - from.y) / uSun.y);
    if (t1 <= t0) continue;
    float jump = (t1 - t0) / float(STEPS), before = 0.;
    for (int i = 0; i <= STEPS; i++) {
      float t = t0 + jump * float(i);
      vec3 p = from + uSun * t;
      float y = (p.y - uSpot[k].z) / uTall[k];
      if (y < 0.) continue;
      vec2 wall = wallAt(k, y);
      float q = distance(p.xz, uSpot[k].xy), wide = (t + 3.) * .0082, middle = q - .5 * (wall.x + wall.y);
      if (before * middle < 0.) {
        // The ray went through the wall. Close to the rim it only half did.
        float back = middle / (middle - before);
        free = min(free, 1. - smoothstep(-wide, wide, top - p.y + uSun.y * jump * back));
      } else free = min(free, smoothstep(-wide, wide, max(q - wall.x, wall.y - q)));
      before = middle;
    }
    if (free < .01) return 0.;
  }
  if (uHandle >= 0) {
    float c = cos(uSpin[uHandle]), s = sin(uSpin[uHandle]);
    for (int i = 0; i < 26; i++) {
      vec2 l = texelFetch(uLine, ivec2(6 + i * 6, 0), 0).xy;
      vec3 at = vec3(uSpot[uHandle].x + l.x * c, uSpot[uHandle].z + l.y, uSpot[uHandle].y + l.x * s) - from;
      float t = dot(at, uSun);
      if (t < 12.) continue;
      float wide = t * .0082;
      free = min(free, smoothstep(-wide, wide, length(cross(at, uSun)) - 6.2));
    }
  }
  return free;
}
`;

/** From light to a picture. Only for fragments. */
const DARKROOM = /* glsl */ `
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }

/** The darkroom: true colours, and only what is brighter than paper bends. */
vec3 toScreen(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  if (peak > .72) {
    float most = 1. - .0784 / (peak - .44);
    c *= most / peak;
    c = mix(c, vec3(most), 1. - 1. / (.12 * (peak - most) + 1.));
  }
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  // A grain finer than one step keeps the soft walls free of bands.
  return c + (hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 71.) - 1.) / 255.;
}
vec3 fromScreen(vec3 c) {
  c = toLight(c);
  float peak = max(c.r, max(c.g, c.b));
  if (peak > .72) c *= (.0784 / (1.002 - min(peak, .998)) + .44) / peak;
  return c;
}
`;

export const POT_VERTEX = /* glsl */ `
${COMMON}
uniform sampler2DArray uShape, uSkin;
uniform vec2 uWobble;
in vec2 place;
in float pot;
#ifdef HANDLE
  in vec3 handle, handleNormal;
#endif
flat out int vPot;
out vec3 vAt, vN, vOwn;
/** Open sky, bend, way along the wall, 1 for inside. */
out vec4 vSkin;
/** The place on the painted skin. */
out vec2 vPlace;
void main() {
  int k = int(pot + .5);
  vPot = k;
  float c = cos(uSpin[k]), s = sin(uSpin[k]);
  vec3 own, n;
  #ifdef HANDLE
    own = handle; n = handleNormal;
    vSkin = vec4(.82, .004, handle.y, 0.);
    vPlace = place;
  #else
    ivec3 at = ivec3(int(place.x + .5), 0, k);
    vec4 line = texelFetch(uShape, at, 0);
    vSkin = texelFetch(uSkin, at, 0);
    float a = place.y, ca = cos(a), sa = sin(a);
    own = vec3(line.x * ca, line.y, line.x * sa);
    n = vec3(line.z * ca, line.w, line.z * sa);
    vPlace = vec2(a / (2. * PI), place.x / ${PATH - 1}.);
  #endif
  vOwn = own;
  vec3 turned = vec3(own.x * c - own.z * s, own.y, own.x * s + own.z * c);
  vN = vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c);
  turned.xz += uSpot[k].xy + uWobble * own.y * own.y * .0001;
  turned.y += uSpot[k].z;
  vAt = turned;
  gl_Position = projectionMatrix * viewMatrix * vec4(turned, 1.);
}`;

export const POT = /* glsl */ `
${COMMON}
${DARKROOM}
/** The painted skins: colour and height. Each pot has two, so that one can run over the other. */
uniform sampler2DArray uMap;
uniform float uWays[MANY], uRough[MANY * 2];
/** So many skins further lies the one from before. */
uniform int uLayers;
/** How far the new skin has run over the old one, 0 to 1. */
uniform float uPour;
/** 0 is wet clay on the wheel, 1 is a finished piece. 1 is powder before the fire. */
uniform float uFired, uRaw;
/** A bright window beside the camera, that glossy glaze mirrors. */
uniform vec3 uCardAt, uCardU, uCardV, uCardColour;
flat in int vPot;
in vec3 vAt, vN, vOwn;
in vec4 vSkin;
in vec2 vPlace;
out vec4 colour;

struct Skin { vec3 colour; float rough; float shine; float bump; };

/** Wet clay. The turning wheel draws water and slip out into long streaks round the wall. */
Skin wet(float way) {
  float turn = atan(vOwn.z, vOwn.x);
  vec2 round = vec2(cos(turn), sin(turn));
  float streak = layers(vec3(round * 1.5, way * .13)) * .62 + layers(vec3(round * 3.4 + 8., way * .52)) * .38;
  // Fingers rise while the wheel turns, so their groove is one long spiral.
  float wander = 2.6 * noise(vec3(round * 1.3, way * .04));
  float groove = sin(way * .82 + turn + wander);
  float fine = noise(vec3(round * 5., way * 2.6));
  float film = smoothstep(.40, .62, streak);
  vec3 c = mix(vec3(.128, .090, .066), vec3(.232, .168, .122), .36 * streak + .24 * groove + .1 * fine + .18);
  c = mix(c, vec3(.300, .228, .172), smoothstep(.54, .76, streak) * .42);
  return Skin(c, mix(.13, .36, film) + .06 * fine, 1.15, groove * (.14 + .2 * film) + .1 * (fine - .5));
}

vec3 cardSeen(vec3 p, vec3 r, float rough) {
  vec3 n = cross(uCardU, uCardV);
  float t = dot(uCardAt - p, n) / dot(r, n);
  if (t <= 0.) return vec3(0.);
  vec3 h = p + r * t - uCardAt;
  vec2 q = abs(vec2(dot(h, uCardU) / dot(uCardU, uCardU), dot(h, uCardV) / dot(uCardV, uCardV)));
  float soft = clamp(rough * rough * 5.5, .02, 1.4);
  vec2 inside = smoothstep(vec2(1. + soft), vec2(1. - soft), q);
  return uCardColour * inside.x * inside.y / (1. + soft * soft * 2.);
}

void main() {
  vec3 face = normalize(vN), n = face, v = normalize(cameraPosition - vAt);
  float inside = vSkin.w, open = max(vSkin.x, .4 * (1. - inside));
  Skin skin;
  if (uFired < 1.) skin = wet(vSkin.z);

  if (uFired > 0.) {
    #ifdef HANDLE
      int layer = uCount;
    #else
      int layer = vPot;
    #endif
    float now = 1.;
    if (uPour < 1.) {
      // New glaze runs down from the rim, with some drops in front.
      float turn = vPlace.x * 2. * PI;
      vec3 round = vec3(cos(turn), sin(turn), 0.);
      float drop = 10. * noise(round * 2.3) + 16. * pow(noise(round * 6. + 5.), 3.);
      float edge = uTall[vPot] * (1. - uPour * 1.25) + 12. - drop * smoothstep(0., .3, uPour);
      now = max(smoothstep(-.4, .4, vOwn.y - edge), inside * step(.12, uPour));
    }
    vec2 size = vec2(textureSize(uMap, 0).xy), wide = max(1. / size, vec2(fwidth(vPlace.x), fwidth(vPlace.y)) * .8);
    wide.x = min(wide.x, .01);
    #define AT(o) mix(texture(uMap, vec3(vPlace + o, float(layer + uLayers))), texture(uMap, vec3(vPlace + o, float(layer))), now)
    vec4 k = AT(vec2(0.));
    float up = (AT(vec2(0., wide.y)).a - AT(vec2(0., -wide.y)).a) / (2. * wide.y);
    float side = (AT(vec2(wide.x, 0.)).a - AT(vec2(-wide.x, 0.)).a) / (2. * wide.x);
    #ifdef HANDLE
      vec3 dx = dFdx(vAt), dy = dFdy(vAt), tx = cross(dy, face), ty = cross(face, dx);
      vec2 hx = vec2(side * dFdx(vPlace.x) + up * dFdx(vPlace.y), side * dFdy(vPlace.x) + up * dFdy(vPlace.y));
      vec3 bent = face - (tx * hx.x + ty * hx.y) / max(abs(dot(dx, tx)), 1e-6) * sign(dot(dx, tx));
    #else
      vec2 away = vAt.xz - uSpot[vPot].xy;
      float far = max(length(away), 1.);
      vec3 round = vec3(-away.y, 0., away.x) / far, along = cross(round, face);
      vec3 bent = face - along * up / uWays[vPot] - round * side / (2. * PI * far);
    #endif
    n = normalize(mix(n, bent, uFired));
    float edge = smoothstep(.05, .34, vSkin.y);
    Skin fired = Skin(toLight(k.rgb), mix(uRough[vPot + ${MANY}], uRough[vPot], now) + .14 * edge, 1., 0.);
    // The foot has no glaze.
    float bare = smoothstep(-.12, -.24, k.a) * (1. - inside) * step(vOwn.y, 16.);
    fired.rough = mix(mix(fired.rough, .95, uRaw), .9, bare);
    fired.shine = mix(mix(1., .3, uRaw), .3, bare);
    if (uFired < 1.) skin = Skin(mix(skin.colour, fired.colour, uFired), mix(skin.rough, fired.rough, uFired), mix(skin.shine, fired.shine, uFired), skin.bump * (1. - uFired));
    else skin = fired;
  }
  if (uFired < 1.) {
    vec2 away = vAt.xz - uSpot[vPot].xy;
    vec3 along = cross(vec3(-away.y, 0., away.x) / max(length(away), 1.), face);
    n = normalize(n + along * skin.bump * .42);
  }

  // Straight from the sun, from the sky, from the paper all around, and from the other wall.
  float facing = dot(n, uSun), turned = smoothstep(.0, .14, dot(face, uSun)), sun = facing > 0. && turned > 0. ? turned * sunOn(vAt + face * 1.6) : 0.;
  vec3 light = uSunColour * max(facing, 0.) * sun;
  light += uSky * open * (.5 + .5 * n.y) * (.72 + .28 * n.z);
  vec3 below = vec3(vAt.x, .3, vAt.z);
  below.xz += face.xz * (vAt.y * .6 + 12.);
  float lit = inside > .5 ? 1. : mix(.46, 1., sunOn(below));
  light += uPaper * ((.5 - .5 * n.y) * lit * mix(.75, 1., exp(-vAt.y / 90.)) + .20 * max(-n.z, 0.) * (.5 + .5 * n.y)) * mix(open, 1., .4) * (1. - .8 * inside);
  light += vec3(.13, .135, .14) * max(dot(n, normalize(uCardAt - vAt)), 0.) * open;
  light += skin.colour * (uSunColour * .30 + uSky * .4) * (1. - open) * inside * 1.25;

  float nv = clamp(dot(n, v), .001, 1.);
  float glass = (.0426 + .9574 * pow(1. - nv, 5.) * (1. - skin.rough * .7)) * skin.shine;
  vec3 c = skin.colour * light * (1. - glass);

  vec3 r = reflect(-v, n);
  float hidden = mix(1., open, .8);
  // The paper that glaze mirrors, darker where the pot stands in its own light.
  vec3 hit = vAt + r * (max(vAt.y, 0.) / max(-r.y, .02));
  float shade = r.y < 0. && inside < .5 ? mix(.46, 1., sunOn(vec3(hit.x, .3, hit.z))) : 1.;
  vec3 above = mix(uSky, uPaper * .95, smoothstep(.15, -.35, r.z));
  vec3 seen = mix(above, uPaper * shade, smoothstep(.04 + skin.rough * .5, -.04 - skin.rough * .5, r.y));
  seen = seen * hidden * hidden + cardSeen(vAt, r, skin.rough) * hidden;
  c += seen * glass;
  if (facing > 0. && sun > 0.) {
    vec3 h = normalize(v + uSun);
    float alpha = max(skin.rough * skin.rough, .0055), a2 = alpha * alpha, nh = clamp(dot(n, h), 0., 1.);
    float q = nh * nh * (a2 - 1.) + 1., spread = a2 / (PI * q * q);
    float dim = .5 / max(mix(2. * facing * nv, facing + nv, alpha), 1e-3);
    float f = .0426 + .9574 * pow(1. - clamp(dot(v, h), 0., 1.), 5.);
    c += uSunColour * PI * min(spread * dim * f * facing, 60.) * sun * skin.shine;
  }

  c *= 1. - .94 * uDark;
  // Above a thousand degrees clay glows from the inside, thin walls first.
  float glow = uHeat * (.72 + .5 * (1. - open) + .25 * layers(vOwn * .03) + .3 * smoothstep(0., uTall[vPot], vOwn.y));
  vec3 hot = mix(vec3(.62, .022, .002), vec3(.98, .20, .012), smoothstep(.2, .85, glow));
  hot = mix(hot, vec3(1., .56, .105), smoothstep(.85, 1.55, glow));
  c = mix(c, hot * (.84 + .16 * skin.colour.g) * mix(.6, 1., sqrt(nv)), smoothstep(0., .62, glow));
  colour = vec4(toScreen(c), 1.);
}`;

/** The empty photo behind everything, as large as object-fit would show it. */
const PLATE = /* glsl */ `
uniform sampler2D uPlate, uPlateBefore;
uniform float uPlateNow;
uniform vec2 uView;
vec3 plate() {
  vec2 p = gl_FragCoord.xy / uView - .5;
  float wide = uView.x / uView.y / .8;
  p = p * vec2(min(wide, 1.), min(1. / wide, 1.)) + .5;
  vec3 c = texture(uPlate, p).rgb;
  if (uPlateNow < 1.) c = mix(texture(uPlateBefore, p).rgb, c, uPlateNow);
  return fromScreen(c);
}
`;

export const TABLE_VERTEX = /* glsl */ `
out vec3 vAt, vPaper;
void main() {
  vPaper = normal;
  vAt = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`;

/** The table, or the head of the wheel. */
export const TABLE = /* glsl */ `
${COMMON}
${DARKROOM}
${PLATE}
uniform sampler2D uShadow;
/** 1 shows the wheel. */
uniform float uWheel, uTurn, uFired;
in vec3 vAt, vPaper;
out vec4 colour;
void main() {
  vec2 p = vAt.xz;
  float far = length(p);
  const float rim = 158.;
  // The head of the wheel is a thick disc: past its edge one sees its side, or the table below it.
  float side = 0., deep = 0.;
  vec3 d = vAt - cameraPosition;
  float A = dot(d.xz, d.xz), B = dot(p, d.xz), D = B * B - A * (far * far - rim * rim), soft = fwidth(D);
  float on = smoothstep(rim + .6, rim - .6, far) * uWheel;
  if (uWheel > 0. && far > rim) {
    float thick = 17. * uWheel;
    if (D > 0. && B < 0.) {
      deep = d.y * (B + sqrt(D)) / A;
      side = smoothstep(thick, thick - .7, deep) * uWheel * min(D / soft, 1.);
    }
    p += d.xz * thick / -d.y;
    far = length(p);
  }
  vec2 q = p / ${AREA}. + .5;
  float room = mix(1., texture(uShadow, q).r, smoothstep(.5, .4, max(abs(q.x - .5), abs(q.y - .5))));
  float sun = sunOn(vec3(p.x, vAt.y + .35, p.y));
  if (uWheel > 0. && on < 1.) {
    // The wheel stands higher than the table, so it throws a shadow of its own.
    vec2 back = p + uSun.xz / uSun.y * 17. * uWheel;
    sun *= 1. - uWheel * smoothstep(rim + 1., rim - 1., length(back)) * (1. - on);
    room *= 1. - .6 * uWheel * smoothstep(rim + 26., rim - 4., far) * (1. - on);
  }
  // What is left of the light in a shadow.
  float high = max(dot(normalize(vPaper), uSun), .05);
  // Bright paper lights its own shadows.
  vec3 ambient = uSky * .8 + uPaper * vec3(.53, .46, .30);
  vec3 all = uSunColour * high + ambient, left = uSunColour * high * sun + ambient * mix(.35 + .65 * room, 1., .5 * sun);
  vec3 c = plate() * left / all;

  if (uWheel > 0.) {
    float a = atan(p.y, p.x) - uTurn, rings = .5 + .5 * sin(far * 1.9 + .8 * sin(far * .31));
    vec2 round = vec2(cos(a), sin(a));
    float foot = wallAt(0, 0.).x, arcs = layers(vec3(round * 1.2, far * .12)), fine = layers(vec3(round * 2.6 + 5., far * .5));
    vec3 steel = mix(vec3(.128, .122, .115), vec3(.235, .224, .21), .34 * rings + .5 * arcs + .16 * fine);
    // Slurry gathers round the foot of the pot, and some of it gets thrown outwards.
    float slip = smoothstep(.5, .72, .62 * arcs + .38 * fine + .36 * exp(-pow(max(far - foot, 0.) / 44., 2.)) - .06);
    float mud = smoothstep(foot + 15., foot + 1., far + 9. * (layers(vec3(round * 2., 5.)) - .5)) * (1. - uFired);
    slip = max(slip * (1. - uFired * .6), mud);
    steel = mix(steel, vec3(.215, .16, .117) * (.86 + .3 * fine), slip * .88);
    float brass = smoothstep(.8, .2, abs(far - 128.)) + smoothstep(.8, .2, abs(far - 96.));
    steel *= 1. - .35 * brass * (1. - slip);
    vec3 v = normalize(-d), top = steel * left * 1.05;
    // Turned metal throws its highlight in a fan.
    vec3 h = normalize(uSun + v), t = normalize(vec3(-vAt.z, 0., vAt.x) + 1e-4);
    float along = dot(t, h);
    top += uSunColour * (.10 + .16 * slip) * pow(max(1. - along * along, 0.), 24.) * sun * h.y;
    top += uSky * (.05 + .7 * pow(1. - max(v.y, 0.), 5.)) * (.5 + .5 * slip) * room;
    top += .10 * smoothstep(1.4, .2, abs(length(vAt.xz) - rim + 1.4));
    c = mix(c, top, on);
    if (side > 0.) {
      vec3 at = vAt + d * (deep / -d.y), m = normalize(vec3(at.x, 0., at.z)), r = reflect(normalize(d), m);
      float bright = smoothstep(.55, .1, abs(atan(r.x, r.z) + .8)) * .8 + smoothstep(.35, .05, abs(atan(r.x, r.z) - .9));
      vec3 metal = vec3(.17, .162, .153) * (uSunColour * max(dot(m, uSun), 0.) + uSky * .6 + uPaper * mix(.25, .55, deep / 17.)) + vec3(.34, .335, .32) * bright;
      metal *= 1. - .5 * smoothstep(1., .2, abs(deep - 8.5));
      c = mix(c, metal, side);
    }
  }
  c = c * (1. - .97 * uDark) + mix(plate(), vec3(.3), .7) * vec3(1., .26, .04) * uHeat * uHeat * uDark * 1.5 * exp(-far / 120.);
  colour = vec4(toScreen(c), 1.);
}`;

/** The wall behind the table. */
export const WALL_SHADE = /* glsl */ `
${COMMON}
${DARKROOM}
${PLATE}
out vec4 colour;
void main() { colour = vec4(toScreen(plate() * (1. - .97 * uDark) + vec3(.004, .003, .002) * uDark), 1.); }`;

/** Collects how much sky every place on the table sees, some rays every frame. */
export const SHADOW = /* glsl */ `
${COMMON}
uniform sampler2D uOld;
uniform float uFrame, uWeight;
in vec2 vUv;
out vec4 colour;

/** Does a pot stand between this point and that direction? */
bool blocked(vec3 from, vec3 way) {
  for (int k = 0; k < uCount; k++) {
    vec2 o = from.xz - uSpot[k].xy, d = way.xz;
    float a = dot(d, d), b = dot(o, d), c = dot(o, o) - uSpot[k].w * uSpot[k].w, h = b * b - a * c;
    if (h <= 0. || a < 1e-9) continue;
    h = sqrt(h);
    float t0 = max((-b - h) / a, 0.), t1 = (-b + h) / a, top = uSpot[k].z + uTall[k];
    if (way.y > 0.) t1 = min(t1, (top - from.y) / way.y);
    if (t1 <= t0) continue;
    float jump = (t1 - t0) / 12., t = t0 + jump * .5;
    for (int i = 0; i < 12; i++, t += jump) {
      vec3 p = from + way * t;
      float y = (p.y - uSpot[k].z) / uTall[k];
      if (y > 0. && y < 1. && length(p.xz - uSpot[k].xy) < wallAt(k, y).x) return true;
    }
  }
  return false;
}

void main() {
  vec3 p = vec3((vUv.x - .5) * ${AREA}., .4, (vUv.y - .5) * ${AREA}.);
  // Nobody sees the table under a foot. Its edge would only make steps.
  for (int k = 0; k < uCount; k++) {
    if (uSpot[k].z > .5) continue;
    vec2 q = p.xz - uSpot[k].xy;
    float foot = wallAt(k, 0.).x + 1.6, far = length(q);
    if (far < foot) p.xz = uSpot[k].xy + q / max(far, .01) * foot;
  }
  float room = 0.;
  const int RAYS = 6;
  for (int i = 0; i < RAYS; i++) {
    vec2 seed = gl_FragCoord.xy + vec2(uFrame * 7.13 + float(i) * 31.7, uFrame * 3.71 + float(i) * 17.3);
    vec2 g = fract(vec2(hash(seed), hash(seed + 57.1)) + uFrame * vec2(.7548777, .5698403) + float(i) * vec2(.17, .5));
    float a = g.x * 2. * PI, r = sqrt(g.y);
    room += blocked(p, vec3(r * cos(a), sqrt(1. - g.y) + .02, r * sin(a)) * 40.) ? 0. : 1.;
  }
  colour = vec4(mix(texture(uOld, vUv).r, room / float(RAYS), uWeight), 0., 0., 1.);
}`;

export const SCREEN_VERTEX = /* glsl */ `
out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

export { PATH };
