import { OWN, ownProduct } from "./pot/own";
import type { CartLine, Colour, Product } from "./types";

export const MAX_QUANTITY = 10;
export const FREE_DELIVERY_FROM = 100_00;
export const DELIVERY = 8_00;

export type CartAction =
  | { type: "add"; slug: string; colourId: string; quantity: number }
  | { type: "setQuantity"; slug: string; colourId: string; quantity: number }
  | { type: "remove"; slug: string; colourId: string }
  | { type: "clear" };

const isSameLine = (
  line: CartLine,
  action: { slug: string; colourId: string },
) => line.slug === action.slug && line.colourId === action.colourId;

const limit = (quantity: number) =>
  Math.min(Math.max(Math.floor(quantity), 0), MAX_QUANTITY);

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const existing = lines.find((line) => isSameLine(line, action));

      if (existing) {
        return cartReducer(lines, {
          ...action,
          type: "setQuantity",
          quantity: existing.quantity + action.quantity,
        });
      }

      const quantity = limit(action.quantity);
      if (quantity === 0) return lines;

      return [
        ...lines,
        { slug: action.slug, colourId: action.colourId, quantity },
      ];
    }

    case "setQuantity": {
      const quantity = limit(action.quantity);

      if (quantity === 0) {
        return lines.filter((line) => !isSameLine(line, action));
      }

      return lines.map((line) =>
        isSameLine(line, action) ? { ...line, quantity } : line,
      );
    }

    case "remove":
      return lines.filter((line) => !isSameLine(line, action));

    case "clear":
      return [];
  }
}

export type DetailedLine = CartLine & {
  product: Product;
  colour: Colour;
  total: number;
};

/**
 * Joins the saved cart with the catalogue.
 * Lines whose product or colour no longer exists are left out, so an old cart
 * in someone's browser can never break the page.
 */
export function detailLines(
  lines: CartLine[],
  products: Product[],
): DetailedLine[] {
  return lines.flatMap((line) => {
    const product =
      line.slug === OWN
        ? ownProduct(line.colourId)
        : products.find((item) => item.slug === line.slug);
    const colour = product?.colours.find((item) => item.id === line.colourId);

    if (!product || !colour) return [];

    return [{ ...line, product, colour, total: product.price * line.quantity }];
  });
}

export type CartTotals = {
  count: number;
  subtotal: number;
  delivery: number;
  total: number;
  /** How much more to spend before delivery is free. 0 when it is free. */
  untilFreeDelivery: number;
};

export function cartTotals(lines: DetailedLine[]): CartTotals {
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const isFree = count === 0 || subtotal >= FREE_DELIVERY_FROM;
  const delivery = isFree ? 0 : DELIVERY;

  return {
    count,
    subtotal,
    delivery,
    total: subtotal + delivery,
    untilFreeDelivery: isFree ? 0 : FREE_DELIVERY_FROM - subtotal,
  };
}

/** Reads a cart from text. Anything that is not a cart becomes an empty one. */
export function parseCart(text: string | null): CartLine[] {
  if (!text) return [];

  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value)) return [];

    return value.filter(
      (line): line is CartLine =>
        typeof line?.slug === "string" &&
        typeof line?.colourId === "string" &&
        Number.isInteger(line?.quantity) &&
        line.quantity > 0 &&
        line.quantity <= MAX_QUANTITY,
    );
  } catch {
    return [];
  }
}
