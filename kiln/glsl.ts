import { PATH } from "@/lib/pot/path";

export const MANY = 5;
export const OUTER = 64;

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
uniform float uTall[MANY];
/** The outer radius at 64 heights, one row for each pot. */
uniform sampler2D uOuter;
/** A window: its middle, and half of its width and height. */
uniform vec3 uLightAt, uLightU, uLightV, uLightColour;
uniform vec3 uRoom, uTable, uBack;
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

float outerAt(int pot, float t) {
  float x = clamp(t, 0., 1.) * ${OUTER - 1}., i = min(floor(x), ${OUTER - 2}.);
  return mix(texelFetch(uOuter, ivec2(int(i), pot), 0).r, texelFetch(uOuter, ivec2(int(i) + 1, pot), 0).r, x - i);
}

/** Does a pot stand between this point and that direction? */
bool blocked(vec3 from, vec3 way, int except) {
  for (int k = 0; k < uCount; k++) {
    if (k == except) continue;
    vec2 o = from.xz - uSpot[k].xy, d = way.xz;
    float a = dot(d, d), b = dot(o, d), c = dot(o, o) - uSpot[k].w * uSpot[k].w, h = b * b - a * c;
    if (h <= 0. || a < 1e-9) continue;
    h = sqrt(h);
    float t0 = max((-b - h) / a, 0.), t1 = (-b + h) / a, top = uSpot[k].z + uTall[k];
    if (way.y > 0.) t1 = min(t1, (top - from.y) / way.y);
    if (t1 <= t0) continue;
    float jump = (t1 - t0) / 14., t = t0 + jump * .5;
    for (int i = 0; i < 14; i++, t += jump) {
      vec3 p = from + way * t;
      float y = (p.y - uSpot[k].z) / uTall[k];
      if (y > 0. && y < 1. && length(p.xz - uSpot[k].xy) < outerAt(k, y)) return true;
    }
  }
  return false;
}

vec3 edgeOf(vec3 a, vec3 b) {
  float x = dot(a, b), y = abs(x);
  float v = .8543985 + (.4965155 + .0145206 * y) * y, k = 3.417594 + (4.1616724 + y) * y, t = v / k;
  float s = x > 0. ? t : .5 * inversesqrt(max(1. - x * x, 1e-7)) - t;
  return cross(a, b) * s;
}
/** How much light the whole window sends to a surface. */
float fromWindow(vec3 p, vec3 n) {
  vec3 a = normalize(uLightAt - uLightU - uLightV - p), b = normalize(uLightAt + uLightU - uLightV - p);
  vec3 c = normalize(uLightAt + uLightU + uLightV - p), d = normalize(uLightAt - uLightU + uLightV - p);
  vec3 f = edgeOf(a, b) + edgeOf(b, c) + edgeOf(c, d) + edgeOf(d, a);
  float l = length(f);
  return max((l * l + dot(f, n)) / (l + 1.), 0.);
}

/** Keeps the colours of a product as they are, and only bends the brightest part. */
vec3 toScreen(vec3 c) {
  float x = min(c.r, min(c.g, c.b)), offset = x < .08 ? x - 6.25 * x * x : .04;
  c -= offset * .35;
  float peak = max(c.r, max(c.g, c.b));
  if (peak > .76) {
    float d = 1. - .76, most = 1. - d * d / (peak + d - .76);
    c *= most / peak;
    c = mix(c, vec3(most), 1. - 1. / (.15 * (peak - most) + 1.));
  }
  return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
}
`;

const SURFACE = /* glsl */ `
uniform vec3 uBase[MANY * 2], uThin[MANY * 2], uThick[MANY * 2], uSpeckColour[MANY * 2];
uniform float uRough[MANY * 2], uSpeck[MANY * 2];
/** The height of the dipping line, or -1. */
uniform float uDip[MANY];
/** 0 is wet clay on the wheel, 1 is a finished piece. */
uniform float uFired;
/** How far down the glaze has come, 0 to 1. */
uniform float uGlazed, uSeed;
/** 1 is glaze before the fire: a matt, pale powder. */
uniform float uRaw;
`;

export const POT_VERTEX = /* glsl */ `
${COMMON}
uniform sampler2DArray uShape, uSkin;
uniform float uSpin[MANY];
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
void main() {
  int k = int(pot + .5);
  vPot = k;
  float c = cos(uSpin[k]), s = sin(uSpin[k]);
  vec3 own, n;
  #ifdef HANDLE
    own = handle; n = handleNormal;
    vSkin = vec4(.82, .004, handle.y, 0.);
  #else
    ivec3 at = ivec3(int(place.x + .5), 0, k);
    vec4 line = texelFetch(uShape, at, 0);
    vSkin = texelFetch(uSkin, at, 0);
    float a = place.y, ca = cos(a), sa = sin(a);
    own = vec3(line.x * ca, line.y, line.x * sa);
    n = vec3(line.z * ca, line.w, line.z * sa);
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
${SURFACE}
flat in int vPot;
in vec3 vAt, vN, vOwn;
in vec4 vSkin;
out vec4 colour;

struct Skin { vec3 colour; float rough; float shine; float bump; };

/** Iron in the clay melts through the glaze in small dark spots. */
float specks(vec3 p, float size, float amount) {
  vec3 cell = floor(p / size);
  float most = 0.;
  for (int i = 0; i < 8; i++) {
    vec3 c = cell + vec3(i & 1, (i >> 1) & 1, i >> 2) - .0;
    float h = hash3(c * 1.7 + 3.1);
    if (h > amount) continue;
    vec3 at = (c + .5 + .7 * (vec3(hash3(c + 11.), hash3(c + 23.), hash3(c + 37.)) - .5)) * size;
    float r = size * (.05 + .17 * hash3(c + 51.) * hash3(c + 63.));
    most = max(most, 1. - smoothstep(r * .55, r * 1.1, distance(p, at)));
  }
  return most;
}

Skin glazed(int g, float bend, float gather) {
  float cloud = layers(vOwn * .022 + float(g) * 5.);
  vec3 c = uBase[g] * (.93 + .16 * cloud);
  c = mix(c, uThick[g], clamp(gather + .35 * smoothstep(.55, .8, cloud), 0., 1.) * .7);
  // On the rim and on ridges the glaze runs off and the clay shines through.
  float thin = smoothstep(.028, .16, bend + .02 * (cloud - .5));
  c = mix(c, uThin[g], thin * .86);
  float dots = max(specks(vOwn, 5.2, uSpeck[g] * .5), .8 * specks(vOwn + 40., 11., uSpeck[g] * .34));
  c = mix(c, uSpeckColour[g], dots * .82);
  return Skin(c, uRough[g] + .1 * thin + .05 * cloud, 1., 0.);
}

Skin bare() {
  float grain = layers(vOwn * .5);
  vec3 c = mix(vec3(.46, .30, .18), vec3(.56, .39, .25), grain);
  c = mix(c, vec3(.16, .09, .05), specks(vOwn + 90., 4., .22) * .7);
  return Skin(c, .85, .25, 0.);
}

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

vec3 roomSeen(vec3 d, float rough) {
  float up = smoothstep(-.35 - rough, .35 + rough, d.y);
  vec3 c = mix(uTable * .62, uRoom * (.75 + .55 * smoothstep(-.1, 1., d.y)), up);
  // A narrow light on the other side draws the edge of the pot.
  float side = atan(d.x, d.z);
  float strip = smoothstep(.17 + rough * .5, .05, abs(side - 1.55)) * smoothstep(-.15, .15, d.y) * smoothstep(1., .55, d.y);
  c += vec3(.95, .97, 1.) * strip * .75 / (1. + rough * 3.);
  // Wet clay also mirrors the bright wall under the window.
  float wall = smoothstep(.62 + rough, .2, abs(side + 1.12)) * smoothstep(-.34 - rough * .4, .1, d.y);
  return c + vec3(1., .97, .92) * wall * 1.5 * (1. - uFired);
}

vec3 windowSeen(vec3 p, vec3 r, float rough) {
  vec3 n = cross(uLightU, uLightV);
  float down = dot(r, n);
  float t = dot(uLightAt - p, n) / down;
  if (t <= 0.) return vec3(0.);
  vec3 h = p + r * t - uLightAt;
  vec2 q = vec2(dot(h, uLightU) / dot(uLightU, uLightU), dot(h, uLightV) / dot(uLightV, uLightV));
  float soft = clamp(rough * rough * t / length(uLightU) * 3.4, .015, 1.6);
  vec2 inside = smoothstep(vec2(1. + soft), vec2(1. - soft), abs(q));
  float bars = 1. - .94 * max(smoothstep(.055 + soft * .6, .03, abs(q.x)), smoothstep(.04 + soft * .6, .02, abs(q.y - .25))) * (1. - smoothstep(.1, .5, soft));
  float spread = 1. / (1. + soft * soft * 2.4);
  return uLightColour * inside.x * inside.y * bars * spread;
}

void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vAt);
  float bend = vSkin.y, way = vSkin.z, inside = vSkin.w;
  // Even in a narrow neck some light arrives from the room.
  float open = max(vSkin.x, .46 * (1. - inside));
  float y = vOwn.y, tall = uTall[vPot];

  // Glaze is dipped, so its edges are never quite straight.
  float turn = atan(vOwn.z, vOwn.x);
  float drip = 3.4 * (noise(vec3(cos(turn) * 2.2, sin(turn) * 2.2, float(vPot) * 7.)) - .5)
    + 1.6 * (noise(vec3(cos(turn) * 7., sin(turn) * 7., 3.)) - .5);
  Skin skin = glazed(vPot * 2, bend, smoothstep(.02, -.05, bend) * .5 + inside * .15);
  float dip = uDip[vPot];
  if (dip >= 0.) {
    float edge = y - dip - drip * 1.8;
    Skin over = glazed(vPot * 2 + 1, bend, smoothstep(9., 0., edge) * .55);
    float in2 = max(smoothstep(-.35, .35, edge), inside);
    skin.colour = mix(skin.colour, over.colour, in2);
    skin.rough = mix(skin.rough, over.rough, in2);
    // The second glaze ends in a thick lip.
    skin.bump += (1. - inside) * .8 * exp(-pow((edge - 1.2) / 1.3, 2.)) * sign(1.2 - edge);
  }
  float foot = 7. + drip * .7;
  float covered = max(smoothstep(foot - .35, foot + .35, y), inside);
  covered *= max(smoothstep(-1.5, 1.5, y - tall * (1. - uGlazed) - drip * 2. + 6. * step(1., uGlazed)), inside * step(.5, uGlazed));
  skin.colour = mix(skin.colour, mix(uBase[vPot * 2 + (dip >= 0. && y > dip + drip * 1.8 ? 1 : 0)], vec3(.62, .60, .57), .42) * (.94 + .1 * layers(vOwn * .09)), uRaw);
  skin.rough = mix(skin.rough, .96, uRaw);
  Skin raw = bare();
  skin.colour = mix(raw.colour, skin.colour * (1. - .25 * exp(-max(y - foot, 0.) * .9) * (1. - inside)), covered);
  skin.rough = mix(raw.rough, skin.rough, covered);
  skin.shine = mix(raw.shine, mix(1., .3, uRaw), covered);
  skin.bump *= covered;
  Skin clay = wet(way);
  skin.colour = mix(clay.colour, skin.colour, uFired);
  skin.rough = mix(clay.rough, skin.rough, uFired);
  skin.shine = mix(clay.shine, skin.shine, uFired);
  skin.bump = mix(clay.bump, skin.bump, uFired);

  // Bumps tilt the surface up or down along the wall.
  vec3 along = normalize(cross(n, normalize(vec3(-vAt.z + uSpot[vPot].y, 1e-3, vAt.x - uSpot[vPot].x))));
  n = normalize(n + along * skin.bump * .5);

  // Light that falls through the opening reaches the inside only in part.
  float reach = 1.;
  if (inside > .5) {
    vec3 l = normalize(uLightAt - vAt);
    float up = max(tall + uSpot[vPot].z - vAt.y, 0.) / max(l.y, .05);
    vec2 q = vAt.xz - uSpot[vPot].xy + l.xz * up;
    float rim = outerAt(vPot, 1.) - 3.;
    reach = smoothstep(rim * 1.22, rim * .7, length(q));
  }
  if (uCount > 1) {
    // The shadow of the pots next to this one.
    float free = 0.;
    for (int i = 0; i < 6; i++) {
      vec2 h = fract(vec2(hash(gl_FragCoord.xy + uSeed), hash(gl_FragCoord.yx + 9. + uSeed)) + float(i) * vec2(.7548777, .5698403));
      vec3 to = uLightAt + uLightU * (h.x * 2. - 1.) + uLightV * (h.y * 2. - 1.) - vAt;
      free += blocked(vAt + n * 1.2, to / 40., vPot) ? 0. : 1.;
    }
    reach *= mix(.12, 1., free / 6.);
  }
  float window = fromWindow(vAt, n) * reach;
  float sky = open * open * (.55 + .45 * n.y * .5 + .25);
  float near = exp(-max(vAt.y, 0.) / 46.);
  vec3 bounce = uTable * max(0., .5 - .5 * n.y) * (.34 + .3 * near) * open;
  // Light that wanders between the walls takes on their colour.
  vec3 inner = skin.colour * (1. - open) * (.16 + .5 * window) * inside;
  vec3 light = uLightColour * window * 1.1 + uRoom * sky + bounce + inner;
  float touch = mix(.35, 1., smoothstep(0., 10., vAt.y - uSpot[vPot].z)) ;
  vec3 c = skin.colour * light * mix(1., touch, 1. - inside);

  vec3 r = reflect(-v, n);
  float facing = clamp(dot(n, v), 0., 1.);
  float f = (mix(.075, .045, uFired) + .955 * pow(1. - facing, 5.) * (1. - skin.rough * .75)) * skin.shine;
  float hidden = mix(1., open, .85);
  vec3 mirror = roomSeen(r, skin.rough) * hidden * hidden + windowSeen(vAt, r, skin.rough) * reach;
  c += mirror * f;
  c *= 1. - .94 * uDark;
  // Above a thousand degrees clay glows from the inside, thin walls first.
  float glow = uHeat * (.72 + .5 * (1. - open) + .25 * layers(vOwn * .03) + .3 * smoothstep(0., tall, y));
  vec3 hot = mix(vec3(.62, .022, .002), vec3(.98, .20, .012), smoothstep(.2, .85, glow));
  hot = mix(hot, vec3(1., .56, .105), smoothstep(.85, 1.55, glow));
  c = mix(c, hot * (.84 + .16 * skin.colour.g) * mix(.6, 1., sqrt(facing)), smoothstep(0., .62, glow));
  colour = vec4(toScreen(c), 1.);
}`;

/** The table, or the head of the wheel. */
export const TABLE_VERTEX = /* glsl */ `
out vec3 vAt;
void main() {
  vAt = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`;

export const AREA = 640;

export const TABLE = /* glsl */ `
${COMMON}
uniform sampler2D uShadow;
/** 1 shows the wheel. */
uniform float uWheel, uTurn, uFired;
in vec3 vAt;
out vec4 colour;
void main() {
  vec2 p = vAt.xz;
  float far = length(p);
  const float rim = 158.;
  // The head of the wheel is a thick disc: past its edge one sees its side, or the table below it.
  float side = 0., deep = 0.;
  vec3 d = vAt - cameraPosition;
  float A = dot(d.xz, d.xz), B = dot(p, d.xz), D = B * B - A * (far * far - rim * rim), soft = fwidth(D);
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
  vec2 seen = texture(uShadow, q).rg;
  float edge = smoothstep(.5, .42, max(abs(q.x - .5), abs(q.y - .5)));
  seen = mix(vec2(1.), seen, edge);
  vec3 base = uTable * (.975 + .05 * layers(vec3(p * .02, 2.)));
  float shine = 0., rough = .6;

  if (uWheel > 0.) {
    float a = atan(p.y, p.x) - uTurn;
    float on = smoothstep(rim + .6, rim - .6, length(vAt.xz));
    float rings = .5 + .5 * sin(far * 1.9 + .8 * sin(far * .31));
    vec2 round = vec2(cos(a), sin(a));
    float foot = outerAt(0, 0.), arcs = layers(vec3(round * 1.2, far * .12)), fine = layers(vec3(round * 2.6 + 5., far * .5));
    vec3 steel = mix(vec3(.112, .106, .10), vec3(.205, .195, .183), .34 * rings + .5 * arcs + .16 * fine);
    // Slurry gathers round the foot of the pot, and some of it gets thrown outwards.
    float slip = smoothstep(.5, .72, .62 * arcs + .38 * fine + .36 * exp(-pow(max(far - foot, 0.) / 44., 2.)) - .06);
    float mud = smoothstep(foot + 15., foot + 1., far + 9. * (layers(vec3(round * 2., 5.)) - .5)) * (1. - uFired);
    slip = max(slip * (1. - uFired * .6), mud);
    steel = mix(steel, vec3(.215, .16, .117) * (.86 + .3 * fine), slip * .88);
    float brass = smoothstep(.8, .2, abs(far - 128.)) + smoothstep(.8, .2, abs(far - 96.));
    steel *= 1. - .35 * brass * (1. - slip);
    base = mix(base, steel, on * uWheel);
    // The head stands higher than the table, so it throws a shadow of its own.
    float under = smoothstep(rim + 17., rim - 11., length(p - vec2(17., -13.))) * .74 + smoothstep(rim + 8., rim, far) * .3;
    seen *= 1. - min(under, .86) * (1. - on) * uWheel;
    base += vec3(.30) * uWheel * smoothstep(1.3, .2, abs(length(vAt.xz) - rim + 1.4)) * .5;
    shine = on * uWheel * (.4 + .6 * slip);
    rough = mix(.42, .2, slip);
  }

  vec3 n = vec3(0., 1., 0.), v = normalize(cameraPosition - vAt);
  float window = fromWindow(vAt, n);
  vec3 c = base * (uLightColour * window * 1.1 * seen.x + uRoom * .86 * seen.y);
  float f = shine * (.05 + .7 * pow(1. - max(v.y, 0.), 5.));
  c += uRoom * f * seen.y * (1. - rough);
  if (uWheel > 0. && shine > 0.) {
    // Turned metal throws its highlight in a fan.
    vec3 h = normalize(normalize(uLightAt - vAt) + v), t = normalize(vec3(-vAt.z, 0., vAt.x) + 1e-4);
    float along = dot(t, h);
    c += uLightColour * .085 * shine * pow(max(1. - along * along, 0.), 26.) * seen.x * max(h.y, 0.);
  }
  if (side > 0.) {
    vec3 at = vAt + d * (deep / -d.y);
    vec3 m = normalize(vec3(at.x, 0., at.z));
    vec3 r = reflect(normalize(d), m);
    float bright = smoothstep(.75, .1, abs(atan(r.x, r.z) + .9)) + .5 * smoothstep(.3, .05, abs(atan(r.x, r.z) - 1.4));
    vec3 metal = vec3(.16, .152, .143) * (uLightColour * fromWindow(at, m) + uRoom * mix(.95, .5, deep / 17.)) + vec3(.5, .49, .47) * bright * .34;
    metal *= 1. - .55 * smoothstep(1., .2, abs(deep - 8.5));
    c = mix(c, metal, side);
  }
  // Towards the back the table becomes the wall.
  float fade = smoothstep(260., 1250., far);
  vec3 wall = uBack * (1. - uDark) + vec3(.045, .034, .028) * uDark;
  c = c * (1. - .97 * uDark) + base * vec3(1., .26, .04) * uHeat * uHeat * uDark * 1.5 * exp(-far / 120.);
  colour = vec4(mix(toScreen(c), wall, fade), 1.);
}`;

/** Collects the soft shadow of the window and of the whole room, some rays every frame. */
export const SHADOW = /* glsl */ `
${COMMON}
uniform sampler2D uOld;
uniform float uFrame, uWeight;
in vec2 vUv;
out vec4 colour;
void main() {
  vec3 p = vec3((vUv.x - .5) * ${AREA}., .4, (vUv.y - .5) * ${AREA}.);
  // Nobody sees the table under a foot. Its edge would only make steps.
  for (int k = 0; k < uCount; k++) {
    if (uSpot[k].z > .5) continue;
    vec2 q = p.xz - uSpot[k].xy;
    float foot = outerAt(k, 0.) + 1.6, far = length(q);
    if (far < foot) p.xz = uSpot[k].xy + q / max(far, .01) * foot;
  }
  float window = 0., room = 0.;
  const int RAYS = 4;
  for (int i = 0; i < RAYS; i++) {
    vec2 seed = gl_FragCoord.xy + vec2(uFrame * 7.13 + float(i) * 31.7, uFrame * 3.71 + float(i) * 17.3);
    vec2 h = vec2(hash(seed), hash(seed + 57.1));
    // Spread evenly over the frames.
    h = fract(h + uFrame * vec2(.7548777, .5698403) + float(i) * vec2(.25, .5));
    vec3 to = uLightAt + uLightU * (h.x * 2. - 1.) + uLightV * (h.y * 2. - 1.) - p;
    window += blocked(p, to / 40., -1) ? 0. : 1.;
    vec2 g = fract(h.yx + vec2(.37, .71));
    float a = g.x * 2. * PI, r = sqrt(g.y);
    room += blocked(p, vec3(r * cos(a), sqrt(1. - g.y) + .02, r * sin(a)) * 40., -1) ? 0. : 1.;
  }
  vec2 fresh = vec2(window, room) / float(RAYS);
  colour = vec4(mix(texture(uOld, vUv).rg, fresh, uWeight), 0., 1.);
}`;

export const SCREEN_VERTEX = /* glsl */ `
out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

/** The wall. */
export const WALL_SHADE = /* glsl */ `
precision highp float;
uniform vec3 uBack;
uniform float uDark;
out vec4 colour;
void main() { colour = vec4(uBack * (1. - uDark) + vec3(.045, .034, .028) * uDark, 1.); }`;

export { PATH };
