"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { updateCart } from "@/lib/browser-store";
import { FREE_DELIVERY_FROM } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { wheelLink } from "@/lib/pot/own";
import type { Product } from "@/lib/types";
import { PotView } from "./pot/pot-view";
import { Quantity } from "./quantity";

export function ProductView({ product }: { product: Product }) {
  const [colour, setColour] = useState(product.colours[0]);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  function addToCart() {
    updateCart({
      type: "add",
      slug: product.slug,
      colourId: colour.id,
      quantity,
    });
    setMessage(`Added ${quantity} in ${colour.name.toLowerCase()}.`);
  }

  return (
    <div className="mt-5 grid items-start gap-10 md:grid-cols-[1.25fr_1fr] lg:gap-20">
      <ViewTransition name={`piece-${product.slug}`}>
        <PotView
          image={colour.image}
          alt={`${product.name} in ${colour.name.toLowerCase()}`}
          pieces={colour.pieces}
        />
      </ViewTransition>

      <div className="md:pt-6">
        <h1 className="text-[clamp(2.25rem,4.4vw,4rem)]">{product.name}</h1>
        <p className="mt-4 text-2xl">{formatMoney(product.price)}</p>
        <p className="mt-5 max-w-md text-lg">{product.summary}</p>

        <fieldset className="mt-9">
          <legend className="font-semibold">
            Colour: <span className="font-normal">{colour.name}</span>
          </legend>
          <div className="mt-3 flex gap-3">
            {product.colours.map((item) => (
              <label
                key={item.id}
                className="grid size-12 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-leaf has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf"
              >
                <input
                  type="radio"
                  name="colour"
                  value={item.id}
                  checked={item.id === colour.id}
                  onChange={() => {
                    setColour(item);
                    setMessage("");
                  }}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className="size-9 rounded-full border border-black/15"
                  style={{ background: item.hex }}
                />
                <span className="sr-only">{item.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-9 flex flex-wrap gap-4">
          <Quantity
            name={product.name}
            value={quantity}
            onChange={setQuantity}
          />
          <button
            type="button"
            disabled={!product.inStock}
            onClick={addToCart}
            className="button flex-1 sm:max-w-xs"
          >
            {product.inStock ? "Add to cart" : "Sold out"}
          </button>
        </div>

        <p role="status" className="mt-4 min-h-7">
          {message && (
            <>
              {message}{" "}
              <Link
                href="/cart/"
                className="font-semibold underline underline-offset-4"
              >
                Go to the cart
              </Link>
            </>
          )}
        </p>

        {product.lowStock && (
          <p className="mb-3 font-medium text-rust">
            Only {product.lowStock} left
          </p>
        )}

        {colour.pieces?.length === 1 && (
          <p>
            <Link
              href={wheelLink(colour.pieces[0].pot)}
              className="underline underline-offset-4 hover:no-underline"
            >
              Change this shape on the wheel
            </Link>
          </p>
        )}

        <ul className="mt-6 divide-y divide-line border-y border-line">
          {product.details.map((detail) => (
            <li key={detail} className="py-3.5">
              {detail}
            </li>
          ))}
          <li className="py-3.5">
            Free delivery from {formatMoney(FREE_DELIVERY_FROM)}
          </li>
        </ul>
      </div>
    </div>
  );
}
