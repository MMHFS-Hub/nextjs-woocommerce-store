/** A pot as a short text, for links and for the cart. */

import { GLAZES } from "./glazes";
import { LIMITS, POINTS, type Pot } from "./pot";

const VERSION = 2;
const NONE = 15;
/** Steps in a millimetre. Fine enough that nobody sees or feels them. */
const FINE = { height: 12, radius: 24 };

/** What is in the text, in this order, and how many bits each number gets. */
const PARTS = [4, 4, 4, 4, 8, 12, ...Array<number>(POINTS).fill(12)];
const SIZE = PARTS.reduce((sum, bits) => sum + bits, 0) / 8;

export function encodePot(pot: Pot) {
  const index = (id: string) => GLAZES.findIndex((glaze) => glaze.id === id);
  const numbers = [
    VERSION,
    index(pot.glaze),
    pot.dip ? index(pot.dip.glaze) : NONE,
    pot.handle ? 1 : 0,
    (pot.dip?.depth ?? 0) * 255,
    pot.height * FINE.height,
    ...pot.radii.map((r) => r * FINE.radius),
  ];
  let bits = "";
  numbers.forEach((x, i) => {
    const whole = Math.min(2 ** PARTS[i] - 1, Math.max(0, Math.round(x)));
    bits += whole.toString(2).padStart(PARTS[i], "0");
  });
  const bytes = bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_");
}

/** Null for anything that is not a pot, such as a link that was cut off. */
export function decodePot(text: string): Pot | null {
  if (!/^[\w-]{20,60}$/.test(text)) return null;
  let bits = "";
  try {
    const plain = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    for (const letter of plain) {
      bits += letter.charCodeAt(0).toString(2).padStart(8, "0");
    }
  } catch {
    return null;
  }
  if (bits.length !== SIZE * 8) return null;

  let at = 0;
  const [version, glaze, dip, handle, depth, height, ...radii] = PARTS.map(
    (many) => parseInt(bits.slice(at, (at += many)), 2),
  );
  if (version !== VERSION || !GLAZES[glaze]) return null;
  const pot: Pot = {
    height: height / FINE.height,
    radii: radii.map((r) => r / FINE.radius),
    glaze: GLAZES[glaze].id,
    dip: GLAZES[dip] ? { glaze: GLAZES[dip].id, depth: depth / 255 } : null,
    handle: handle === 1,
  };
  const { radius } = LIMITS;
  const fits =
    pot.height >= LIMITS.height.low - 0.1 &&
    pot.height <= LIMITS.height.high + 0.1 &&
    pot.radii.every((r) => r >= radius.low - 0.1 && r <= radius.high + 0.1);
  return fits ? pot : null;
}
