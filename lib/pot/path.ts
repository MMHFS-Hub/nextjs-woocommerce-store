/**
 * The cut through a pot as one line: from the middle of the foot up the outside,
 * over the rim and down the inside. Turned round its axis it is the whole pot.
 */

import {
  FLOOR_THICK,
  innerRadius,
  radiusAt,
  WALL,
  type Pot,
  footRing,
} from "./pot";

export const PATH = 240;

export type Path = {
  /** For every point: radius, height, and the direction the surface looks to. */
  shape: Float32Array;
  /** For every point: open sky, bend, way along the line in mm, 1 for inside. */
  skin: Float32Array;
  height: number;
  /** The whole way along the line, in millimetres. */
  way: number;
  /** The widest radius. */
  reach: number;
};

type Point = { r: number; y: number; inside: number };

function rawLine(pot: Pot): Point[] {
  const { height, radii } = pot;
  const list: Point[] = [];
  const add = (r: number, y: number, inside: number) =>
    list.push({ r: Math.max(0, r), y, inside });
  const foot = radiusAt(radii, 0);
  const bevel = Math.min(2.2, foot * 0.2);
  // The potter turns the foot into a ring, so that the pot stands without a wobble.
  const { ring, deep } = footRing(foot, height);
  for (let i = 0; i < 12; i++) add((foot - ring - 3) * (i / 11), deep, 0);
  for (let i = 1; i <= 5; i++) {
    const f = i / 5;
    add(foot - ring - 3 + 3 * f, deep * (1 - f * f * (3 - 2 * f)), 0);
  }
  add(foot - bevel, 0, 0);
  for (let i = 1; i <= 4; i++) {
    const a = (i / 5) * (Math.PI / 2);
    add(foot - bevel + bevel * Math.sin(a), bevel - bevel * Math.cos(a), 0);
  }
  const from = bevel / height;
  for (let i = 0; i <= 96; i++) {
    const t = from + (1 - from) * (i / 96);
    add(radiusAt(radii, t), t * height, 0);
  }
  // Over the rim in a half circle.
  const out = radiusAt(radii, 1);
  const inn = innerRadius(pot, 1);
  const half = (out - inn) / 2;
  for (let i = 1; i < 9; i++) {
    const a = (i / 9) * Math.PI;
    add(
      inn + half + half * Math.cos(a),
      height + WALL * 0.5 * Math.sin(a),
      i > 4 ? 1 : 0,
    );
  }
  const floor = FLOOR_THICK;
  const low = floor / height;
  const round = Math.min(16, innerRadius(pot, low) * 0.45, height * 0.3);
  for (let i = 0; i <= 84; i++) {
    const t = 1 - (1 - low) * (i / 84);
    const y = t * height;
    // The inside meets the floor in a curve.
    const rise = Math.max(0, 1 - (y - floor) / round);
    add(
      innerRadius(pot, t) -
        round * (1 - Math.sqrt(Math.max(0, 1 - rise * rise))),
      y,
      1,
    );
  }
  add(0, floor, 1);
  return list;
}

/** How much light reaches a point past the pot itself, looked at in the cut. */
function openness(points: Point[], normals: [number, number][], every: number) {
  const RAYS = 11;
  const list = new Float32Array(points.length);
  // Both walls of the cut. The rays only have to know every few points.
  const walls: [number, number, number, number][] = [];
  for (let i = 0; i + every < points.length; i += every) {
    const a = points[i];
    const b = points[i + every];
    walls.push(
      [a.r, a.y, b.r - a.r, b.y - a.y],
      [-a.r, a.y, a.r - b.r, b.y - a.y],
    );
  }
  for (let i = 0; i < points.length; i += 2) {
    const [nx, ny] = normals[i];
    const ox = points[i].r + nx * 0.8;
    const oy = points[i].y + ny * 0.8;
    let sum = 0;
    let all = 0;
    for (let k = 0; k < RAYS; k++) {
      const a = ((k + 0.5) / RAYS - 0.5) * Math.PI;
      const weight = Math.cos(a);
      const dx = nx * Math.cos(a) - ny * Math.sin(a);
      const dy = nx * Math.sin(a) + ny * Math.cos(a);
      let blocked = false;
      for (const [x, y, ex, ey] of walls) {
        const d = dx * ey - dy * ex;
        if (Math.abs(d) < 1e-9) continue;
        const t = ((x - ox) * ey - (y - oy) * ex) / d;
        const u = ((x - ox) * dy - (y - oy) * dx) / d;
        if (t > 0.5 && u >= 0 && u <= 1) {
          blocked = true;
          break;
        }
      }
      all += weight;
      if (!blocked) sum += weight;
    }
    list[i] = sum / all;
  }
  for (let i = 1; i < points.length; i += 2) {
    list[i] = (list[i - 1] + (list[i + 1] ?? list[i - 1])) / 2;
  }
  return list;
}

export function pathOf(pot: Pot): Path {
  const raw = rawLine(pot);
  const way = [0];
  for (let i = 1; i < raw.length; i++) {
    way.push(
      way[i - 1] + Math.hypot(raw[i].r - raw[i - 1].r, raw[i].y - raw[i - 1].y),
    );
  }
  const total = way[way.length - 1];
  const points: Point[] = [];
  let k = 0;
  for (let i = 0; i < PATH; i++) {
    const s = (i / (PATH - 1)) * total;
    while (k < raw.length - 2 && way[k + 1] < s) k++;
    const f = (s - way[k]) / Math.max(1e-6, way[k + 1] - way[k]);
    const a = raw[k];
    const b = raw[k + 1];
    points.push({
      r: a.r + (b.r - a.r) * f,
      y: a.y + (b.y - a.y) * f,
      inside: f < 0.5 ? a.inside : b.inside,
    });
  }
  points[0].r = 0;
  points[PATH - 1].r = 0;

  const normals = points.map((_, i): [number, number] => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(PATH - 1, i + 1)];
    const x = b.y - a.y;
    const y = a.r - b.r;
    const long = Math.hypot(x, y) || 1;
    return [x / long, y / long];
  });
  normals[0] = [0, -1];
  normals[PATH - 1] = [0, 1];

  const open = openness(points, normals, 6);
  const step = total / (PATH - 1);
  const shape = new Float32Array(PATH * 4);
  const skin = new Float32Array(PATH * 4);
  let reach = 0;
  for (let i = 0; i < PATH; i++) {
    const { r, y, inside } = points[i];
    reach = Math.max(reach, r);
    shape.set([r, y, normals[i][0], normals[i][1]], i * 4);
    // How fast the direction turns: positive where the surface bulges out.
    let turn = 0;
    for (let k = i - 2; k < i + 2; k++) {
      const a = normals[Math.min(PATH - 1, Math.max(0, k))];
      const b = normals[Math.min(PATH - 1, Math.max(0, k + 1))];
      turn += Math.atan2(b[1] * a[0] - b[0] * a[1], a[0] * b[0] + a[1] * b[1]);
    }
    const bend = turn / (4 * step);
    skin.set([open[i], bend, i * step, inside], i * 4);
  }
  return { shape, skin, height: pot.height, way: total, reach };
}
