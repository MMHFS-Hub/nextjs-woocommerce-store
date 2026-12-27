"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useMemo, useState, ViewTransition } from "react";
import { asset } from "@/lib/asset";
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

/** The last tile fills whatever is left of its row. */
const REST = ["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"];

export function Collection({ products }: { products: Product[] }) {
  // The controls answer at once, the pieces follow and glide to their new places.
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const [shown, setShown] = useState<Filter>(NO_FILTER);
  const visible = useMemo(
    () => filterProducts(products, shown),
    [products, shown],
  );

  const change = (part: Partial<Filter>) => {
    const next = { ...filter, ...part };
    setFilter(next);
    startTransition(() => setShown(next));
  };

  return (
    <section id="collection" className="page mt-24 scroll-mt-8">
      <h2 className="text-4xl lg:text-6xl">The collection</h2>

      <div className="mt-9 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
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
            placeholder="Search, for example ink"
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
        <div className="@container">
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-14">
            {visible.map((product) => (
              <li key={product.slug}>
                <ProductCard product={product} />
              </li>
            ))}
            <li
              className={`${visible.length % 2 ? "" : "col-span-2"} ${REST[visible.length % 3]}`}
            >
              <ViewTransition name="piece-own">
                <Link href="/wheel/" className="group block">
                  <div className="own-tile overflow-hidden bg-wall">
                    <Image
                      src={asset("/scenes/clay.webp")}
                      alt="Wet clay on a potter's wheel"
                      width={880}
                      height={1080}
                      className="size-full object-cover object-[50%_62%] transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <h3 className="mt-4 text-lg underline-offset-4 group-hover:underline sm:text-xl">
                    Your own piece
                  </h3>
                  <p className="mt-1 text-muted">
                    Shape it on the wheel and pick the glaze.
                  </p>
                </Link>
              </ViewTransition>
            </li>
          </ul>
        </div>
      ) : (
        <div className="mt-4 border-y border-line py-16 text-center">
          <p className="text-xl font-semibold">No piece matches this search</p>
          <p className="mt-3">
            <button
              type="button"
              onClick={() => change(NO_FILTER)}
              className="cursor-pointer underline underline-offset-4"
            >
              Show all pieces
            </button>{" "}
            or{" "}
            <Link href="/wheel/" className="underline underline-offset-4">
              make your own
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
