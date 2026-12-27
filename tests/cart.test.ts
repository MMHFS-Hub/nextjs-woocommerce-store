import { describe, expect, it } from "vitest";
import {
  cartReducer,
  cartTotals,
  DELIVERY,
  detailLines,
  MAX_QUANTITY,
  parseCart,
} from "@/lib/cart";
import { sampleProducts } from "@/lib/catalog/sample";
import { encodePot } from "@/lib/pot/code";
import { OWN } from "@/lib/pot/own";
import { priceOf, type Pot } from "@/lib/pot/pot";
import { SHAPES } from "@/lib/pot/shapes";
import type { CartLine } from "@/lib/types";

const mug = { slug: "large-mug", colourId: "olive" };
const jar = { slug: "moon-jar", colourId: "ink" };

const totalsOf = (lines: CartLine[]) =>
  cartTotals(detailLines(lines, sampleProducts));

describe("cartReducer", () => {
  it("adds up the same piece instead of adding a second line", () => {
    const once = cartReducer([], { type: "add", ...mug, quantity: 1 });
    const twice = cartReducer(once, { type: "add", ...mug, quantity: 2 });

    expect(twice).toEqual([{ ...mug, quantity: 3 }]);
  });

  it("keeps two colours of one piece apart", () => {
    const olive = cartReducer([], { type: "add", ...mug, quantity: 1 });
    const both = cartReducer(olive, {
      type: "add",
      slug: mug.slug,
      colourId: "rust",
      quantity: 1,
    });

    expect(both).toHaveLength(2);
  });

  it("never goes above the maximum", () => {
    const lines = cartReducer([{ ...mug, quantity: 9 }], {
      type: "add",
      ...mug,
      quantity: 5,
    });

    expect(lines[0].quantity).toBe(MAX_QUANTITY);
  });

  it("removes a line when its quantity becomes 0", () => {
    const lines = cartReducer([{ ...mug, quantity: 1 }], {
      type: "setQuantity",
      ...mug,
      quantity: 0,
    });

    expect(lines).toEqual([]);
  });

  it("does not change the cart it was given", () => {
    const before: CartLine[] = [{ ...mug, quantity: 1 }];
    cartReducer(before, { type: "add", ...mug, quantity: 1 });

    expect(before).toEqual([{ ...mug, quantity: 1 }]);
  });
});

describe("cartTotals", () => {
  it("adds delivery to a small order and says how much is missing", () => {
    expect(totalsOf([{ ...mug, quantity: 2 }])).toEqual({
      count: 2,
      subtotal: 56_00,
      delivery: DELIVERY,
      total: 64_00,
      untilFreeDelivery: 44_00,
    });
  });

  it("delivers for free from 100 dollars", () => {
    const totals = totalsOf([
      { ...mug, quantity: 1 },
      { ...jar, quantity: 1 },
    ]);

    expect(totals).toMatchObject({ subtotal: 116_00, delivery: 0 });
  });

  it("costs nothing when the cart is empty", () => {
    expect(totalsOf([]).total).toBe(0);
  });

  it("adds pieces that customers made themselves, each at its own price", () => {
    const own: Pot = {
      ...SHAPES.bowl,
      radii: [...SHAPES.bowl.radii],
      glaze: "sea",
      dip: null,
      handle: false,
    };
    const dipped: Pot = { ...own, dip: { glaze: "ink", depth: 0.5 } };

    expect(
      totalsOf([
        { slug: OWN, colourId: encodePot(own), quantity: 1 },
        { slug: OWN, colourId: encodePot(dipped), quantity: 2 },
        { slug: OWN, colourId: "somebody-changed-this-text", quantity: 1 },
      ]),
    ).toMatchObject({ count: 3, subtotal: priceOf(own) + 2 * priceOf(dipped) });
  });

  it("leaves out pieces that are no longer in the shop", () => {
    expect(
      totalsOf([{ slug: "old-plate", colourId: "ink", quantity: 1 }]).count,
    ).toBe(0);
  });
});

describe("parseCart", () => {
  it("reads a saved cart", () => {
    expect(parseCart(JSON.stringify([{ ...mug, quantity: 2 }]))).toEqual([
      { ...mug, quantity: 2 },
    ]);
  });

  it.each([null, "", "not json", "{}", '[{"slug":1}]', '[{"slug":"a"}]'])(
    "turns %j into an empty cart",
    (text) => {
      expect(parseCart(text)).toEqual([]);
    },
  );

  it("drops quantities that make no sense", () => {
    const text = JSON.stringify([
      { ...mug, quantity: -2 },
      { ...mug, quantity: 1.5 },
      { ...jar, quantity: 500 },
    ]);

    expect(parseCart(text)).toEqual([]);
  });
});
