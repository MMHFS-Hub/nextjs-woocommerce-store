import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sampleProducts } from "@/lib/catalog/sample";
import { GLAZES } from "@/lib/pot/glazes";
import { shelvesOf, slugOf } from "@/lib/shelves";

const missing = (names: string[]) =>
  names
    .flatMap((name) => [`public${name}.avif`, `public${name}.webp`])
    .filter((file) => !existsSync(file));

describe("photos", () => {
  it.each(sampleProducts.map((product) => [product.name, product] as const))(
    "are there for %s in every glaze, with the empty table for the 3D view",
    (_, product) => {
      const names = product.colours.flatMap(({ image, use }) => [
        image,
        `${image}-plate`,
        ...(use ? [use] : []),
      ]);

      expect(missing(names)).toEqual([]);
    },
  );

  it("are there for every glaze", () => {
    const names = GLAZES.flatMap(({ id }) => [
      `/glazes/${id}`,
      `/glazes/test-${id}`,
      `/scenes/table-${id}`,
      `/scenes/table-${id}-small`,
      `/scenes/plate-${id}`,
    ]);

    expect(missing([...names, "/scenes/wheel"])).toEqual([]);
  });
});

describe("the collection", () => {
  it("shows all eight glazes in its first eight pieces", () => {
    const first = sampleProducts
      .slice(0, 8)
      .map(({ colours }) => colours[0].glaze);

    expect(new Set(first).size).toBe(GLAZES.length);
  });

  it("never puts the same glaze side by side", () => {
    const glazes = sampleProducts.map(({ colours }) => colours[0].glaze);

    for (const columns of [2, 3, 4]) {
      glazes.forEach((glaze, i) => {
        if ((i + 1) % columns) expect(glazes[i + 1]).not.toBe(glaze);
        expect(glazes[i + columns]).not.toBe(glaze);
      });
    }
  });

  it("gives pots that stand together their own spots and drops", () => {
    for (const { pieces = [] } of sampleProducts.flatMap((p) => p.colours)) {
      const seeds = pieces.map(({ seed }) => seed);

      expect(seeds).not.toContain(undefined);
      expect(new Set(seeds).size).toBe(seeds.length);
    }
  });
});

describe("shelvesOf", () => {
  it("makes a page for everything and one for each kind of piece", () => {
    expect(
      shelvesOf(sampleProducts).map(({ slug, count }) => [slug, count]),
    ).toEqual([
      ["all", 10],
      ["vases", 4],
      ["mugs-and-cups", 3],
      ["bowls-and-plates", 3],
    ]);
  });

  it("has no pages without products", () => {
    expect(shelvesOf([])).toEqual([]);
  });

  it.each([
    ["Mugs and cups", "mugs-and-cups"],
    ["  Tea & coffee! ", "tea-coffee"],
  ])("turns %j into an address", (name, slug) => {
    expect(slugOf(name)).toBe(slug);
  });
});
