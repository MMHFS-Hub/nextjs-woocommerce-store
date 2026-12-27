import { describe, expect, it } from "vitest";
import { sampleProducts } from "@/lib/catalog/sample";
import { createOrderNumber, validateCheckout } from "@/lib/checkout";
import { categoriesOf, filterProducts, NO_FILTER } from "@/lib/filter";

const names = (filter: Partial<typeof NO_FILTER>) =>
  filterProducts(sampleProducts, { ...NO_FILTER, ...filter }).map(
    (product) => product.name,
  );

describe("filterProducts", () => {
  it("shows every piece without a filter", () => {
    expect(names({})).toHaveLength(sampleProducts.length);
  });

  it("offers every category once", () => {
    expect(categoriesOf(sampleProducts)).toEqual([
      "Vases",
      "Mugs and cups",
      "Bowls and plates",
    ]);
  });

  it("filters by category", () => {
    expect(names({ category: "Vases" })).toEqual([
      "Tall vase",
      "Moon jar",
      "Bottle vase",
      "Planter",
    ]);
  });

  it("finds a piece by name and colour together", () => {
    expect(names({ query: "  Vase CHALK " })).toEqual([
      "Tall vase",
      "Bottle vase",
    ]);
  });

  it("sorts by price without changing the original list", () => {
    const before = sampleProducts.map((product) => product.name);

    expect(names({ sort: "price-low" })[0]).toBe("Large mug");
    expect(names({ sort: "price-high" })[0]).toBe("Moon jar");
    expect(sampleProducts.map((product) => product.name)).toEqual(before);
  });
});

describe("validateCheckout", () => {
  const form = {
    name: "Sara Khan",
    email: "sara@example.com",
    address: "12 Garden Road",
    city: "Lahore",
    postcode: "54000",
    country: "Pakistan",
  };

  it("accepts a complete form", () => {
    expect(validateCheckout(form)).toEqual({});
  });

  it("names every empty field, and treats spaces as empty", () => {
    const errors = validateCheckout({ ...form, name: "   ", city: "" });

    expect(Object.keys(errors)).toEqual(["name", "city"]);
  });

  it.each(["sara", "sara@example", "sara @example.com"])(
    "does not accept %j as an email address",
    (email) => {
      expect(validateCheckout({ ...form, email }).email).toMatch(/Check/);
    },
  );
});

describe("createOrderNumber", () => {
  it("is short and easy to read out loud", () => {
    expect(createOrderNumber()).toMatch(/^M-[A-Z34679]{6}$/);
    expect(createOrderNumber()).not.toMatch(/[BIOS]/);
  });
});
