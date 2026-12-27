"use client";

import Link from "next/link";
import { updateCart } from "@/lib/browser-store";
import type { DetailedLine } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { OWN, wheelLink } from "@/lib/pot/own";
import { LinePicture } from "../line-picture";
import { Quantity } from "../quantity";

/** What is in the cart. The panel, the cart page and the checkout show the same rows. */
export function CartLines({
  lines,
  fixed,
}: {
  lines: DetailedLine[];
  /** Only shows the pieces, without buttons. */
  fixed?: boolean;
}) {
  return (
    <ul className="divide-y divide-line">
      {lines.map((line) => {
        const name = `${line.product.name} in ${line.colour.name.toLowerCase()}`;
        const target = { slug: line.slug, colourId: line.colourId };
        const own = line.slug === OWN ? line.colour.pieces?.[0].pot : undefined;

        return (
          <li
            key={`${line.slug}-${line.colourId}`}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] gap-x-4 py-4"
          >
            <div
              className="row-span-2 self-start"
              data-glaze={line.colour.glaze}
            >
              <LinePicture name={name} image={line.colour.image} own={own} />
            </div>
            <div>
              <Link
                href={
                  own
                    ? `${wheelLink(own)}&step=yours`
                    : `/products/${line.slug}/?colour=${line.colourId}`
                }
                className="leading-snug font-semibold underline-offset-4 hover:underline"
              >
                {line.product.name}
              </Link>
              <p className="leading-snug text-muted">
                {line.colour.name}
                {fixed && line.quantity > 1 && `, ${line.quantity} pieces`}
              </p>
            </div>
            <p className="text-right font-semibold">
              {formatMoney(line.total)}
            </p>
            {!fixed && (
              <div className="col-span-2 col-start-2 flex items-center justify-between self-end">
                <Quantity
                  name={name}
                  value={line.quantity}
                  onChange={(quantity) =>
                    updateCart({ type: "setQuantity", ...target, quantity })
                  }
                />
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  onClick={() => updateCart({ type: "remove", ...target })}
                  className="plain-link text-muted hover:text-ink"
                >
                  Remove
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
