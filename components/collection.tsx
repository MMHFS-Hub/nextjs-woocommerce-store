"use client";

import { useMemo, useState } from "react";
import {
  categoriesOf,
  filterProducts,
  NO_FILTER,
  type Filter,
  type Sort,
} from "@/lib/filter";
import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";

const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price, low to high" },
  { value: "price-high", label: "Price, high to low" },
  { value: "name", label: "Name" },
];

export function Collection({ products }: { products: Product[] }) {
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const visible = useMemo(
    () => filterProducts(products, filter),
    [products, filter],
  );

  const change = (part: Partial<Filter>) =>
    setFilter((current) => ({ ...current, ...part }));

  return (
    <section id="collection" className="page mt-20 scroll-mt-8">
      <h2 className="text-4xl lg:text-5xl">The collection</h2>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
          {[null, ...categoriesOf(products)].map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={filter.category === category}
              onClick={() => change({ category })}
              className="min-h-11 cursor-pointer rounded-full border border-[#8d9284] px-5 transition-colors hover:border-ink aria-pressed:border-leaf aria-pressed:bg-leaf aria-pressed:text-white"
            >
              {category ?? "All"}
            </button>
          ))}
        </div>

        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          <input
            type="search"
            aria-label="Search the collection"
            placeholder="Search, for example olive"
            value={filter.query}
            onChange={(event) => change({ query: event.target.value })}
            className="field basis-full sm:w-64 sm:basis-auto"
          />
          <select
            aria-label="Sort by"
            value={filter.sort}
            onChange={(event) => change({ sort: event.target.value as Sort })}
            className="field basis-full sm:w-auto sm:basis-auto"
          >
            {SORTS.map((sort) => (
              <option key={sort.value} value={sort.value}>
                {sort.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p role="status" className="mt-6 text-muted">
        {visible.length} {visible.length === 1 ? "piece" : "pieces"}
      </p>

      {visible.length > 0 ? (
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
          {visible.map((product) => (
            <li key={product.slug}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 border-y border-line py-16 text-center">
          <p className="text-xl font-semibold">No piece matches this search</p>
          <button
            type="button"
            onClick={() => setFilter(NO_FILTER)}
            className="mt-3 cursor-pointer underline underline-offset-4"
          >
            Show all pieces
          </button>
        </div>
      )}
    </section>
  );
}
