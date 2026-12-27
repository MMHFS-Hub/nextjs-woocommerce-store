import { radiusAt, type Pot } from "./pot";

/** The middle line of a pulled handle, from the top of the wall to the bottom. */
export function handleLine({ height, radii }: Pot): [x: number, y: number][] {
  const top = 0.84;
  const low = 0.24;
  const out = Math.min(34, height * 0.36);
  const at = (t: number, by: number): [number, number] => [
    radiusAt(radii, t) + by,
    t * height,
  ];
  return [
    at(top, -3.5),
    at(top + 0.015, out * 0.55),
    at(top - 0.12, out * 0.98),
    at(0.5, out * 1.02),
    at(low + 0.08, out * 0.62),
    at(low, -3.5),
  ];
}

/** The same line as an SVG path. Drawings look down, so heights are negative. */
export function handlePath(pot: Pot) {
  const points = handleLine(pot);
  const p = (x: number, y: number) => `${x.toFixed(1)} ${(-y).toFixed(1)}`;
  let path = `M${p(...points[0])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [
      points[i - 1] ?? points[i],
      points[i],
      points[i + 1],
      points[i + 2] ?? points[i + 1],
    ];
    path += `C${p(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${p(c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6)} ${p(...c)}`;
  }
  return path;
}
