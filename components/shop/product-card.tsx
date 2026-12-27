"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { updateCart } from "@/lib/browser-store";
import { formatMoney } from "@/lib/money";
import { show } from "@/lib/panels";
import type { Product } from "@/lib/types";
import { Photo } from "../photo";
import { PlusIcon } from "../site/icons";

/**
 * A piece on the board. The photo is the whole tile, and its words stand on the
 * empty part of the table.
 */
export function ProductCard({
  product,
  colourId,
  first,
  heading: Heading = "h3",
}: {
  product: Product;
  colourId?: string;
  first?: boolean;
  heading?: "h2" | "h3";
}) {
  const [colour, setColour] = useState(
    product.colours.find(({ id }) => id === colourId) ?? product.colours[0],
  );
  const name = `${product.name} in ${colour.name.toLowerCase()}`;

  return (
    <article
      className="tile"
      data-glaze={colour.glaze}
      data-use={colour.use !== undefined}
    >
      <ViewTransition name={`piece-${product.slug}`}>
        <Link
          href={`/products/${product.slug}/${colour === product.colours[0] ? "" : `?colour=${colour.id}`}`}
          className="absolute inset-0 -outline-offset-4"
          aria-label={name}
        >
          <Photo
            key={colour.id}
            src={colour.image}
            alt=""
            width={800}
            height={1000}
            first={first}
          />
          {colour.use && (
            <Photo
              src={colour.use}
              alt=""
              width={800}
              height={1000}
              className="tile-use"
            />
          )}
          <span className="tile-shade" />
        </Link>
      </ViewTransition>

      {product.inStock && (
        <button
          type="button"
          aria-label={`Add ${name} to the cart`}
          onClick={() => {
            updateCart({
              type: "add",
              slug: product.slug,
              colourId: colour.id,
              quantity: 1,
            });
            show("cart");
          }}
          className="tile-add icon-button"
        >
          <PlusIcon />
        </button>
      )}

      <div className="tile-foot pointer-events-none">
        <Heading className="name">{product.name}</Heading>
        <p className="name">
          {product.inStock ? formatMoney(product.price) : "Sold out"}
        </p>
        <div
          role="group"
          aria-label={`Glaze of ${product.name}`}
          className="dots pointer-events-auto w-fit"
        >
          {product.colours.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.name}
              aria-label={item.name}
              aria-pressed={item === colour}
              onClick={() => setColour(item)}
              style={{ "--dot": item.hex } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
    </article>
  );
}
