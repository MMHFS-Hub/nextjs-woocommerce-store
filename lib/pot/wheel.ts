/**
 * The clay on the wheel. Hands push the wall in or out, or pull it up. No clay
 * gets lost: a pot that is squeezed has to grow, and one that opens sinks down.
 * Height times average radius stays the same, whatever the hands do and undo.
 */

import { LIMITS, POINTS, type Pot } from "./pot";

type Clay = Pick<Pot, "height" | "radii">;

const clamp = (x: number, low: number, high: number) =>
  Math.min(high, Math.max(low, x));

/** As far as wet clay can lean before it falls: 1 is 45 degrees. */
const LEAN = 1.5;

const mean = (radii: number[]) =>
  radii.reduce((sum, r) => sum + r, 0) / radii.length;

/** Takes kinks out and keeps the wall from leaning too far. */
function steady(radii: number[], height: number, before: number[]) {
  const step = height / (POINTS - 1);
  const next = radii.map((r) =>
    clamp(r, LIMITS.radius.low, LIMITS.radius.high),
  );
  for (let round = 0; round < 6; round++) {
    for (let i = 1; i < POINTS; i++) {
      // A plate may lean more than a vase, but not more than it did.
      const most = Math.max(LEAN * step, Math.abs(before[i] - before[i - 1]));
      const by = next[i] - next[i - 1];
      const over = Math.abs(by) - most;
      if (over <= 0) continue;
      const half = (Math.sign(by) * over) / 2;
      next[i] -= half;
      next[i - 1] += half;
    }
  }
  return next;
}

/**
 * Presses the wall.
 * @param at where the fingers are, 0 at the foot to 1 at the rim
 * @param by how far they push, in millimetres; outwards is positive
 * @param wide how much of the wall moves along, as a part of the height
 */
export function press(clay: Clay, at: number, by: number, wide = 0.13): Clay {
  const moved = clay.radii.map((r, i) => {
    const away = (i / (POINTS - 1) - at) / wide;
    // The foot holds on to the wheel.
    const grip = 0.35 + 0.65 * Math.min(1, i / 4);
    return r + by * Math.exp(-0.5 * away * away) * grip;
  });
  const radii = steady(moved, clay.height, clay.radii);
  const height = (clay.height * mean(clay.radii)) / mean(radii);
  return {
    radii,
    height: clamp(height, LIMITS.height.low, LIMITS.height.high),
  };
}

/** Pulls the rim up or pushes it down. The wall gets narrower or wider for it. */
export function pull(clay: Clay, by: number): Clay {
  const { low, high } = LIMITS.height;
  const height = clamp(clay.height + by, low, high);
  // The foot sticks to the wheel, so the wall above it has to give more.
  const share = clay.radii.map((_, i) => 0.25 + 0.75 * Math.min(1, i / 5));
  const gives = mean(clay.radii.map((r, i) => r * share[i]));
  const before = mean(clay.radii);
  const k = (before * (clay.height / height) - before) / gives;
  const radii = clay.radii.map((r, i) =>
    clamp(r * (1 + k * share[i]), LIMITS.radius.low, LIMITS.radius.high),
  );
  return { radii, height };
}

/** Sets one of the named places of the pot, for sliders and keyboards. */
export const PLACES = [
  { name: "Rim", at: 1 },
  { name: "Neck", at: 0.78 },
  { name: "Belly", at: 0.45 },
  { name: "Foot", at: 0.06 },
] as const;

/** A lump of clay, centred and opened, ready to be shaped. */
export const LUMPS = [
  { name: "Small", weight: "300 g", clay: lump(66, 47) },
  { name: "Medium", weight: "600 g", clay: lump(104, 62) },
  { name: "Large", weight: "1.1 kg", clay: lump(150, 84) },
] as const;

function lump(height: number, radius: number): Clay {
  return {
    height,
    radii: Array.from({ length: POINTS }, (_, i) => {
      const t = i / (POINTS - 1);
      return radius * (1.02 - 0.1 * t + 0.05 * Math.sin(Math.PI * t));
    }),
  };
}
