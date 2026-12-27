import type { GlazeId } from "./pot/glazes";
import type { Product } from "./types";

/** A part of the shop with its own page: everything, or one kind of piece. */
export type Shelf = {
  slug: string;
  name: string;
  count: number;
  image: string;
  glaze?: GlazeId;
};

export const slugOf = (category: string) =>
  category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** "All pieces" first, then every category once, in the order of the products. */
export function shelvesOf(products: Product[]): Shelf[] {
  if (products.length === 0) return [];
  const names = [...new Set(products.map(({ category }) => category))];
  const shelf = (
    slug: string,
    name: string,
    items: Product[],
    from: Product,
  ) => ({
    slug,
    name,
    count: items.length,
    image: from.colours[0].image,
    glaze: from.colours[0].glaze,
  });

  return [
    shelf("all", "All pieces", products, products[products.length - 1]),
    ...names.map((name) => {
      const items = products.filter(({ category }) => category === name);
      return shelf(slugOf(name), name, items, items[0]);
    }),
  ];
}
