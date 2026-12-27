import { PATH, pathOf } from "./path";
import type { Pot } from "./pot";

const TURNS = 160;

type Point = readonly [x: number, y: number, z: number];
/** Three corners, counted anticlockwise when seen from outside. */
export type Triangle = readonly [Point, Point, Point];

/** The wall of a pot as triangles, with the y axis pointing up. */
function wall(pot: Pot): Triangle[] {
  const { shape } = pathOf(pot);
  const at = (i: number, k: number): Point => {
    const angle = ((k % TURNS) / TURNS) * Math.PI * 2;
    const r = shape[i * 4];
    return [r * Math.cos(angle), shape[i * 4 + 1], r * Math.sin(angle)];
  };
  const list: Triangle[] = [];
  for (let k = 0; k < TURNS; k++) {
    for (let i = 0; i < PATH - 1; i++) {
      const a = at(i, k);
      const b = at(i + 1, k);
      const c = at(i + 1, k + 1);
      const d = at(i, k + 1);
      // At the axis two corners fall together, which leaves only one triangle.
      if (shape[(i + 1) * 4] > 0) list.push([a, b, c]);
      if (shape[i * 4] > 0) list.push([a, c, d]);
    }
  }
  return list;
}

/**
 * The shape as a file for 3D printers and CAD programs, in millimetres.
 * @param more parts that are joined to the pot, such as the handle
 */
export function potToStl(pot: Pot, more: Triangle[] = []): ArrayBuffer {
  // Printers build upwards along z.
  const upright = ([x, y, z]: Point) => [x, -z, y];
  const triangles = [...wall(pot), ...more].map((one) => one.map(upright));
  const buffer = new ArrayBuffer(84 + triangles.length * 50);
  const view = new DataView(buffer);
  view.setUint32(80, triangles.length, true);
  triangles.forEach(([a, b, c], i) => {
    const u = b.map((x, j) => x - a[j]);
    const v = c.map((x, j) => x - a[j]);
    const n = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const long = Math.hypot(...n) || 1;
    [n.map((x) => x / long), a, b, c].forEach((point, j) => {
      point.forEach((x, m) =>
        view.setFloat32(84 + i * 50 + j * 12 + m * 4, x, true),
      );
    });
  });
  return buffer;
}
