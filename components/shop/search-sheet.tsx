"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { filterProducts, NO_FILTER } from "@/lib/filter";
import { formatMoney } from "@/lib/money";
import { show, usePanel } from "@/lib/panels";
import type { Product } from "@/lib/types";
import { Photo } from "../photo";
import { CloseIcon, SearchIcon } from "../site/icons";
import { PanelDialog } from "./dialog";

const IDEAS = ["Vase", "Bowl", "Chalk", "Rust", "Tea", "Oven"];
const MOST = 5;

export function SearchSheet({ products }: { products: Product[] }) {
  const path = usePathname();
  const open = usePanel() === "search";
  const [query, setQuery] = useState("");
  const found = useMemo(
    () => filterProducts(products, { ...NO_FILTER, query }),
    [products, query],
  );

  useEffect(() => show(null), [path]);

  return (
    <PanelDialog panel="search" name="Search" className="sheet">
      {open && (
        <div className="page pb-(--block)">
          <div className="flex h-(--header) items-center gap-3 border-b border-ink">
            <SearchIcon className="flex-none" />
            <input
              type="search"
              autoFocus
              aria-label="Search the shop"
              placeholder="Search a piece or a glaze"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              // The browser would only empty the field.
              onKeyDown={(event) => event.key === "Escape" && show(null)}
              className="h-full min-w-0 flex-1 bg-transparent text-xl outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="button"
              aria-label="Close the search"
              onClick={() => show(null)}
              className="icon-button -mr-3"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                aria-pressed={query === idea}
                onClick={() => setQuery(query === idea ? "" : idea)}
                className="chip"
              >
                {idea}
              </button>
            ))}
            <p role="status" className="ml-auto text-muted">
              {found.length} {found.length === 1 ? "piece" : "pieces"}
            </p>
          </div>

          {found.length > 0 ? (
            <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
              {found.slice(0, MOST).map((product) => {
                const words = query.toLowerCase().split(/\s+/).filter(Boolean);
                const colour =
                  product.colours.find(({ name }) =>
                    words.some((word) => name.toLowerCase().includes(word)),
                  ) ?? product.colours[0];
                return (
                  <li key={product.slug} data-glaze={colour.glaze}>
                    <Link
                      href={`/products/${product.slug}/?colour=${colour.id}`}
                      className="group block"
                    >
                      <Photo
                        src={colour.image}
                        alt=""
                        width={400}
                        height={400}
                        className="aspect-square w-full bg-(--face) object-cover"
                      />
                      <span className="mt-2 flex justify-between gap-3">
                        <span className="font-medium underline-offset-4 group-hover:underline">
                          {product.name}
                        </span>
                        {formatMoney(product.price)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-6">
              Nothing in the shop is called that.{" "}
              <Link href="/wheel/" className="plain-link">
                Make it yourself on the wheel
              </Link>
            </p>
          )}
        </div>
      )}
    </PanelDialog>
  );
}
