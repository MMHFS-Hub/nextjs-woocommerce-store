/** What the potter has to know to throw a piece that a customer designed. */

import { glazeOf } from "./glazes";
import { grams, radiusAt, type Pot } from "./pot";

/** Clay gets smaller while it dries and burns, so it is thrown larger. */
const SHRINKS = 0.12;
/** Part of the wet clay that leaves as water and steam. */
const DRIES = 0.27;

export type Measure = {
  name: string;
  /** How high above the table, in millimetres. */
  at: number;
  /** From side to side, in millimetres. */
  across: number;
};

/** The places where a potter holds the callipers: rim, neck, belly and foot. */
export function measures(pot: Pot): Measure[] {
  const steps = 64;
  const radius = (i: number) => radiusAt(pot.radii, i / steps);
  const at = (name: string, i: number): Measure => ({
    name,
    at: (pot.height * i) / steps,
    across: radius(i) * 2,
  });

  let belly = 0;
  for (let i = 1; i <= steps; i++) if (radius(i) > radius(belly)) belly = i;
  let neck = belly;
  for (let i = belly; i <= steps; i++) if (radius(i) < radius(neck)) neck = i;

  const list = [at("Rim", steps)];
  const hasNeck =
    neck < steps - 2 &&
    radius(steps) - radius(neck) > 1.5 &&
    radius(belly) - radius(neck) > 4;
  if (hasNeck) list.push(at("Neck", neck));
  if (belly > 4 && belly < steps - 4) list.push(at("Belly", belly));
  list.push(at("Foot", 0));
  return list;
}

/** The size on the wheel, before the piece shrinks to the wanted size. */
export const thrown = (mm: number) => mm / (1 - SHRINKS);

/** Grams of wet clay to start with. */
export const clayFor = (pot: Pot) =>
  Math.ceil(grams(pot) / (1 - DRIES) / 50) * 50;

export function glazing({ glaze, dip, height }: Pot) {
  const first = `${glazeOf(glaze).name} all over`;
  if (!dip) return first;
  const deep = ((height * dip.depth) / 10).toFixed(1);
  return `${first}, then the rim ${deep} cm deep into ${glazeOf(dip.glaze).name.toLowerCase()}`;
}
