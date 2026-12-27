import type { Colour, Product } from "../types";
import { decodePot, encodePot } from "./code";
import { glazeOf } from "./glazes";
import { grams, millilitres, priceOf, widthOf, type Pot } from "./pot";

/** The "product" that customers make on the wheel. Its colour is the whole design. */
export const OWN = "own-piece";

export const cm = (mm: number) =>
  `${(mm / 10).toFixed(mm < 100 ? 1 : 0).replace(".0", "")} cm`;

export function glazeText({ glaze, dip }: Pot) {
  const name = glazeOf(glaze).name;
  return dip
    ? `${name}, dipped in ${glazeOf(dip.glaze).name.toLowerCase()}`
    : name;
}

export const sizeText = (pot: Pot) =>
  `${cm(pot.height)} high, ${cm(widthOf(pot))} wide`;

export function holdsText(pot: Pot) {
  const ml = millilitres(pot);
  if (ml >= 1000)
    return `Holds ${(Math.round(ml / 100) / 10).toFixed(1)} litres`;
  return `Holds ${Math.round(ml / 10) * 10}\u00a0ml`;
}

export const weightText = (pot: Pot) =>
  `${(Math.round(grams(pot) / 50) * 50).toLocaleString("en-US")} g`;

/**
 * Turns the design from a cart into something that can be sold. Price and size are
 * worked out again from the design, so nobody can change them in their browser.
 */
export function ownProduct(code: string): (Product & { pot: Pot }) | null {
  const pot = decodePot(code);
  if (!pot) return null;
  const colour: Colour = {
    id: code,
    name: glazeText(pot),
    hex: glazeOf(pot.glaze).hex,
    glaze: pot.glaze,
    image: "",
    pieces: [{ pot }],
  };
  return {
    slug: OWN,
    name: "Your own piece",
    category: "From the wheel",
    price: priceOf(pot),
    summary: "Shaped by you.",
    details: [sizeText(pot), holdsText(pot)],
    colours: [colour],
    inStock: true,
    pot,
  };
}

export const wheelLink = (pot: Pot) => `/wheel/?pot=${encodePot(pot)}`;
