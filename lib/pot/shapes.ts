/** The shapes of the collection. Each one can be the start of a piece of your own. */

import { outline, type Pot } from "./pot";

type Shape = Pick<Pot, "height" | "radii" | "handle">;

const shape = (
  height: number,
  points: [number, number][],
  handle = false,
): Shape => ({
  height,
  radii: outline(points),
  handle,
});

export const SHAPES = {
  vase: shape(240, [
    [0, 36],
    [0.08, 41],
    [0.38, 60],
    [0.62, 52],
    [0.8, 28],
    [0.9, 22],
    [1, 29],
  ]),
  mug: shape(
    98,
    [
      [0, 39],
      [0.06, 43],
      [0.5, 45],
      [0.9, 44],
      [1, 44.5],
    ],
    true,
  ),
  bowl: shape(72, [
    [0, 30],
    [0.06, 35],
    [0.3, 60],
    [0.65, 77],
    [1, 85],
  ]),
  jar: shape(180, [
    [0, 42],
    [0.05, 47],
    [0.28, 78],
    [0.52, 90],
    [0.76, 78],
    [0.93, 48],
    [1, 47],
  ]),
  tumbler: shape(92, [
    [0, 30],
    [0.06, 34],
    [0.5, 38],
    [1, 40],
  ]),
  bottle: shape(220, [
    [0, 40],
    [0.06, 46],
    [0.28, 55],
    [0.5, 44],
    [0.68, 21],
    [0.86, 14],
    [1, 19],
  ]),
  plate: shape(26, [
    [0, 74],
    [0.2, 86],
    [0.55, 114],
    [1, 134],
  ]),
  teaBowl: shape(78, [
    [0, 26],
    [0.08, 30],
    [0.32, 52],
    [0.7, 60],
    [1, 59],
  ]),
  planter: shape(168, [
    [0, 56],
    [0.05, 61],
    [0.4, 78],
    [0.85, 88],
    [0.93, 92],
    [1, 92],
  ]),
  dish: shape(58, [
    [0, 78],
    [0.08, 86],
    [0.45, 116],
    [1, 142],
  ]),
} satisfies Record<string, Shape>;

export type ShapeName = keyof typeof SHAPES;

/** The same shape, larger or smaller. */
export const scaled = (
  { height, radii, handle }: Shape,
  by: number,
): Shape => ({
  height: height * by,
  radii: radii.map((r) => r * by),
  handle,
});
