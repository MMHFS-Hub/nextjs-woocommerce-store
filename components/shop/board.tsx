import Link from "next/link";
import { ViewTransition } from "react";
import { asset } from "@/lib/asset";
import type { Product } from "@/lib/types";
import { Photo } from "../photo";
import { ProductCard } from "./product-card";

/**
 * How many places the last tile fills, so that no row of the board has a gap.
 * It leaves out a row that it would have for itself.
 */
const REST = {
  2: ["col-span-2", "col-span-1"],
  3: [
    "@min-[46rem]:hidden",
    "@min-[46rem]:col-span-2",
    "@min-[46rem]:col-span-1",
  ],
  4: [
    "@min-[70rem]:hidden",
    "@min-[70rem]:block @min-[70rem]:col-span-3",
    "@min-[70rem]:block @min-[70rem]:col-span-2",
    "@min-[70rem]:block @min-[70rem]:col-span-1",
  ],
};

/** Photos from edge to edge. */
export function Board({
  products,
  pick,
  own = true,
  heading,
}: {
  products: Product[];
  /** Which colour a tile shows first. */
  pick?: (product: Product) => string | undefined;
  /** Ends with the tile for a piece of one's own. */
  own?: boolean;
  /** The level of the names, one below the title above the board. */
  heading?: "h2" | "h3";
}) {
  const n = products.length;

  return (
    <div className="board-room">
      <ul className="board">
        {products.map((product, i) => (
          <li key={product.slug}>
            <ProductCard
              product={product}
              colourId={pick?.(product)}
              first={i < 4}
              heading={heading}
            />
          </li>
        ))}
        {own && (
          <li
            className={`${REST[2][n % 2]} ${REST[3][n % 3]} ${REST[4][n % 4]}`}
          >
            <ViewTransition name="piece-own">
              <Link
                href="/wheel/"
                className="tile group block"
                data-glaze="chalk"
              >
                <Photo
                  src={asset("/scenes/wheel")}
                  alt="Wet clay on a potter's wheel"
                  width={1600}
                  height={1000}
                  className="object-[86%_50%] transition-transform duration-700 group-hover:scale-[1.02]"
                />
                <span className="tile-foot">
                  <span>
                    <span className="name block underline-offset-4 group-hover:underline">
                      Your own piece
                    </span>
                    <span className="mt-1 block">Shape it on the wheel</span>
                  </span>
                </span>
              </Link>
            </ViewTransition>
          </li>
        )}
      </ul>
    </div>
  );
}
