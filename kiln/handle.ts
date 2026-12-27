import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DataTexture,
  FloatType,
  RGBAFormat,
  Vector3,
} from "three";
import { handleLine } from "@/lib/pot/handle";
import type { Pot } from "@/lib/pot/pot";
import type { Triangle } from "@/lib/pot/stl";
import { HANDLE } from "./glsl";

const ALONG = 64;
const ROUND = 24;

const curveOf = (pot: Pot) => {
  const curve = new CatmullRomCurve3(
    handleLine(pot).map(([x, y]) => new Vector3(x, y, 0)),
    false,
    "centripetal",
  );
  curve.arcLengthDivisions = 400;
  return curve;
};

/** A strap, wider where it meets the mug. Half of its width and of its thickness. */
function strap(t: number) {
  const flare = 1 + 0.75 * Math.exp(-t * 13) + 0.62 * Math.exp(-(1 - t) * 13);
  return {
    wide: 8.6 * flare * (1 - 0.12 * t),
    thick: 4.3 * (0.55 + 0.45 * flare ** 1.35),
  };
}

/** The middle line, its flat side and its size as a small table that shaders can read. */
export function handleTable(pot?: Pot, table?: DataTexture) {
  const texture =
    table ??
    new DataTexture(
      new Float32Array(HANDLE * 2 * 4),
      HANDLE,
      2,
      RGBAFormat,
      FloatType,
    );
  if (!pot) return texture;
  const data = texture.image.data as unknown as Float32Array;
  const curve = curveOf(pot);
  for (let i = 0; i < HANDLE; i++) {
    const t = i / (HANDLE - 1);
    const at = curve.getPointAt(t);
    const way = curve.getTangentAt(t);
    const { wide, thick } = strap(t);
    data.set([at.x, at.y, -way.y, way.x], i * 4);
    data.set([wide, thick, 0, 0], (HANDLE + i) * 4);
  }
  texture.userData.way = curve.getLength();
  texture.needsUpdate = true;
  return texture;
}

/** A pulled handle: flat like a strap, with a groove where the thumb went. */
export function handleGeometry(pot: Pot, index: number) {
  const curve = curveOf(pot);
  const position: number[] = [];
  const place: number[] = [];
  const triangles: number[] = [];
  const point = new Vector3();
  const way = new Vector3();
  const power = (x: number, by: number) => Math.sign(x) * Math.abs(x) ** by;
  for (let i = 0; i <= ALONG; i++) {
    const t = i / ALONG;
    curve.getPointAt(t, point);
    curve.getTangentAt(t, way);
    const { wide, thick } = strap(t);
    for (let k = 0; k <= ROUND; k++) {
      const a = (k / ROUND) * Math.PI * 2;
      const s = Math.sin(a);
      const off =
        thick *
        power(Math.cos(a), 0.82) *
        (1 - 0.16 * Math.exp(-((s / 0.42) ** 2)));
      position.push(
        point.x - way.y * off,
        point.y + way.x * off,
        wide * power(s, 0.86),
      );
      place.push(k / ROUND, t);
      if (i < ALONG && k < ROUND) {
        const a0 = i * (ROUND + 1) + k;
        const b0 = a0 + ROUND + 1;
        triangles.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
  }
  const normal = normalsOf(position);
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
    new BufferAttribute(new Float32Array(place), 2),
  );
  geometry.setAttribute(
    "pot",
    new BufferAttribute(new Float32Array(count).fill(index), 1),
  );
  geometry.setIndex(triangles);
  return geometry;
}

/** Smooth normals of the closed tube, from its neighbours on all sides. */
function normalsOf(position: number[]) {
  const at = (i: number, k: number) => {
    const j =
      (Math.min(ALONG, Math.max(0, i)) * (ROUND + 1) + ((k + ROUND) % ROUND)) *
      3;
    return new Vector3(position[j], position[j + 1], position[j + 2]);
  };
  const list: number[] = [];
  for (let i = 0; i <= ALONG; i++) {
    for (let k = 0; k <= ROUND; k++) {
      const along = at(i + 1, k).sub(at(i - 1, k));
      const round = at(i, k + 1).sub(at(i, k - 1));
      list.push(...along.cross(round).normalize().multiplyScalar(-1).toArray());
    }
  }
  return list;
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
