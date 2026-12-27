import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Vector3,
} from "three";
import { handleLine } from "@/lib/pot/handle";
import type { Pot } from "@/lib/pot/pot";
import type { Triangle } from "@/lib/pot/stl";

const ALONG = 44;
const ROUND = 14;

/** A pulled handle: flat like a strap, wider where it meets the mug. */
export function handleGeometry(pot: Pot, index: number) {
  const curve = new CatmullRomCurve3(
    handleLine(pot).map(([x, y]) => new Vector3(x, y, 0)),
    false,
    "centripetal",
  );
  const position: number[] = [];
  const normal: number[] = [];
  const triangles: number[] = [];
  const side = new Vector3(0, 0, 1);
  const point = new Vector3();
  const way = new Vector3();
  const flat = new Vector3();
  for (let i = 0; i <= ALONG; i++) {
    const t = i / ALONG;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, way);
    flat.crossVectors(side, way).normalize();
    const flare = 1 + 0.55 * Math.exp(-t * 9) + 0.35 * Math.exp(-(1 - t) * 9);
    const wide = 8.2 * flare * (1 - 0.16 * t);
    const thick = 4.1 * (0.6 + 0.4 * flare);
    for (let k = 0; k <= ROUND; k++) {
      const a = (k / ROUND) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      position.push(
        point.x + flat.x * thick * c,
        point.y + flat.y * thick * c,
        point.z + side.z * wide * s,
      );
      const n = new Vector3(
        flat.x * c * wide,
        flat.y * c * wide,
        s * thick,
      ).normalize();
      normal.push(n.x, n.y, n.z);
      if (i < ALONG && k < ROUND) {
        const a0 = i * (ROUND + 1) + k;
        const b0 = a0 + ROUND + 1;
        triangles.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  const count = position.length / 3;
  geometry.setAttribute(
    "handle",
    new BufferAttribute(new Float32Array(position), 3),
  );
  geometry.setAttribute(
    "handleNormal",
    new BufferAttribute(new Float32Array(normal), 3),
  );
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(position), 3),
  );
  geometry.setAttribute(
    "place",
    new BufferAttribute(new Float32Array(count * 2), 2),
  );
  geometry.setAttribute(
    "pot",
    new BufferAttribute(new Float32Array(count).fill(index), 1),
  );
  geometry.setIndex(triangles);
  return geometry;
}

/** The handle with closed ends, for the 3D file. The ends are inside the wall. */
export function handleSolid(pot: Pot): Triangle[] {
  const geometry = handleGeometry(pot, 0);
  const place = geometry.getAttribute("position");
  const point = (i: number) =>
    [place.getX(i), place.getY(i), place.getZ(i)] as const;
  const middle = (ring: number) => {
    let sum = [0, 0, 0];
    for (let k = 0; k < ROUND; k++) {
      sum = point(ring * (ROUND + 1) + k).map((x, m) => sum[m] + x / ROUND);
    }
    return sum as [number, number, number];
  };
  const order = Array.from(geometry.getIndex()!.array);
  const list: Triangle[] = [];
  for (let i = 0; i < order.length; i += 3) {
    list.push([point(order[i]), point(order[i + 2]), point(order[i + 1])]);
  }
  for (const [ring, turned] of [
    [0, false],
    [ALONG, true],
  ] as const) {
    const centre = middle(ring);
    for (let k = 0; k < ROUND; k++) {
      const a = point(ring * (ROUND + 1) + k);
      const b = point(ring * (ROUND + 1) + ((k + 1) % ROUND));
      list.push(turned ? [centre, a, b] : [centre, b, a]);
    }
  }
  geometry.dispose();
  return list;
}
