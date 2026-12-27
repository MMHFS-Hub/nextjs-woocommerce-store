import type { Product } from "./types";

export type Sort = "featured" | "price-low" | "price-high" | "name";

export type Filter = {
  /** Null shows every category. */
  category: string | null;
  query: string;
  sort: Sort;
};

export const NO_FILTER: Filter = {
  category: null,
  query: "",
  sort: "featured",
};

/** Every category once, in the order of the products. */
export function categoriesOf(products: Product[]): string[] {
  return [...new Set(products.map(({ category }) => category))];
}

const compare: Record<Sort, (a: Product, b: Product) => number> = {
  featured: () => 0,
  "price-low": (a, b) => a.price - b.price,
  "price-high": (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

export function filterProducts(
  products: Product[],
  { category, query, sort }: Filter,
): Product[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  return products
    .filter((product) => category === null || product.category === category)
    .filter((product) => {
      const text = [
        product.name,
        product.summary,
        ...product.details,
        ...product.colours.map((colour) => colour.name),
      ]
        .join(" ")
        .toLowerCase();

      return words.every((word) => text.includes(word));
    })
    .toSorted(compare[sort]);
}
