/**
 * A pot is an outline: the radius of its outside at 17 heights, from foot to rim.
 * The pieces in the shop, the clay on the wheel, the price and the 3D file all
 * come from these numbers. Lengths are millimetres.
 */

import type { GlazeId } from "./glazes";

export const POINTS = 17;

export type Pot = {
  height: number;
  /** 17 radii at equal steps, foot first. */
  radii: number[];
  glaze: GlazeId;
  /** A second glaze, dipped from the rim down to this part of the height. */
  dip: { glaze: GlazeId; depth: number } | null;
  handle: boolean;
};

export const LIMITS = {
  height: { low: 22, high: 300 },
  radius: { low: 11, high: 165 },
} as const;

export const WALL = 4.6;
const FLOOR = 6.5;
/** Grams in a cubic centimetre of fired stoneware. */
const DENSITY = 2.2;

const clamp = (x: number, low: number, high: number) =>
  Math.min(high, Math.max(low, x));

/** The radius at a height, 0 to 1. A smooth line through all points. */
export function radiusAt(radii: number[], t: number) {
  const last = radii.length - 1;
  const x = clamp(t, 0, 1) * last;
  const i = Math.min(last - 1, Math.floor(x));
  const f = x - i;
  const b = radii[i];
  const c = radii[i + 1];
  const a = i ? radii[i - 1] : 2 * b - c;
  const d = i + 2 <= last ? radii[i + 2] : 2 * c - b;
  return (
    b +
    0.5 *
      f *
      (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  );
}

/** Turns a few points of a drawing into the 17 radii of a pot. */
export function outline(points: [height: number, radius: number][]) {
  return Array.from({ length: POINTS }, (_, i) => {
    const t = i / (POINTS - 1);
    let k = 0;
    while (k < points.length - 2 && points[k + 1][0] <= t) k++;
    const [x0, y0] = points[k];
    const [x1, y1] = points[k + 1];
    const slope = (j: number) => {
      const before = points[Math.max(0, j - 1)];
      const after = points[Math.min(points.length - 1, j + 1)];
      return (after[1] - before[1]) / (after[0] - before[0]);
    };
    const h = x1 - x0;
    const u = clamp((t - x0) / h, 0, 1);
    const u2 = u * u;
    const u3 = u2 * u;
    const r =
      (2 * u3 - 3 * u2 + 1) * y0 +
      (u3 - 2 * u2 + u) * h * slope(k) +
      (3 * u2 - 2 * u3) * y1 +
      (u3 - u2) * h * slope(k + 1);
    return Math.round(r * 2) / 2;
  });
}

export const widthOf = (pot: Pot) => {
  let most = 0;
  for (let i = 0; i <= 64; i++)
    most = Math.max(most, radiusAt(pot.radii, i / 64));
  return most * 2;
};

/** How much wall there is sideways, where the wall leans. */
const sideways = (radii: number[], height: number, t: number) => {
  const e = 0.01;
  const lean =
    (radiusAt(radii, t + e) - radiusAt(radii, t - e)) / (2 * e * height);
  return WALL * Math.min(3.2, Math.hypot(1, lean));
};

export const innerRadius = (pot: Pot, t: number) =>
  Math.max(0, radiusAt(pot.radii, t) - sideways(pot.radii, pot.height, t));

/** What fits in, up to a finger below the rim. */
export function millilitres(pot: Pot) {
  const steps = 160;
  const top = Math.max(FLOOR, pot.height - Math.min(10, pot.height * 0.14));
  const step = (top - FLOOR) / steps;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const y = FLOOR + (i + 0.5) * step;
    sum += Math.PI * innerRadius(pot, y / pot.height) ** 2 * step;
  }
  return Math.round(sum / 1000);
}

/** The area of the wall, which stays the same while clay is thrown. */
export function wallArea(pot: Pick<Pot, "height" | "radii">) {
  const steps = 64;
  let sum = 0;
  let before = radiusAt(pot.radii, 0);
  for (let i = 1; i <= steps; i++) {
    const r = radiusAt(pot.radii, i / steps);
    sum += Math.PI * (before + r) * Math.hypot(r - before, pot.height / steps);
    before = r;
  }
  return sum;
}

/** The hollow under the foot: how wide its ring is, and how deep it goes. */
export const footRing = (foot: number, height: number) => ({
  ring: Math.min(9, foot * 0.22),
  deep: Math.min(3.2, height * 0.05),
});

export function grams(pot: Pot) {
  const [foot] = pot.radii;
  const { ring, deep } = footRing(foot, pot.height);
  const floor =
    Math.PI * (foot ** 2 * FLOOR - Math.max(0, foot - ring - 1.5) ** 2 * deep);
  const handle = pot.handle ? 14_000 : 0;
  return Math.round(((wallArea(pot) * WALL + floor + handle) / 1000) * DENSITY);
}

/** In cents: the clay, the work on the wheel, and the work with two glazes. */
export function priceOf(pot: Pot) {
  const work = 22_00 + (pot.handle ? 6_00 : 0) + (pot.dip ? 5_00 : 0);
  return Math.round((work + grams(pot) * 5.2) / 100) * 100;
}

export const FLOOR_THICK = FLOOR;
