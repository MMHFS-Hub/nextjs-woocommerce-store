"use client";

import Link from "next/link";
import { updateCart, useCart } from "@/lib/browser-store";
import { cartTotals, detailLines } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { OWN, wheelLink } from "@/lib/pot/own";
import type { Product } from "@/lib/types";
import { EmptyCart } from "./empty-cart";
import { LinePicture } from "./line-picture";
import { OrderSummary } from "./order-summary";
import { Quantity } from "./quantity";

export function CartView({ products }: { products: Product[] }) {
  const { lines, isLoading } = useCart();
  if (isLoading) return <div className="min-h-96" />;

  const detailed = detailLines(lines, products);
  if (detailed.length === 0) return <EmptyCart />;

  return (
    <div className="mt-10 grid items-start gap-12 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
      <ul className="divide-y divide-line border-y border-line">
        {detailed.map((line) => {
          const name = `${line.product.name} in ${line.colour.name.toLowerCase()}`;
          const target = { slug: line.slug, colourId: line.colourId };
          const own =
            line.slug === OWN ? line.colour.pieces?.[0].pot : undefined;

          return (
            <li
              key={`${line.slug}-${line.colourId}`}
              className="grid grid-cols-[6rem_1fr] gap-x-5 gap-y-4 py-6 sm:grid-cols-[8rem_1fr_auto]"
            >
              <LinePicture name={name} image={line.colour.image} own={own} />

              <div>
                <Link
                  href={
                    own
                      ? `${wheelLink(own)}&step=yours`
                      : `/products/${line.slug}/`
                  }
                  className="text-lg font-semibold hover:underline"
                >
                  {line.product.name}
                </Link>
                <p className="text-muted">{line.colour.name}</p>
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  onClick={() => updateCart({ type: "remove", ...target })}
                  className="mt-3 cursor-pointer underline underline-offset-4 hover:no-underline"
                >
                  Remove
                </button>
              </div>

              <div className="col-span-2 flex items-center justify-between gap-6 sm:col-span-1 sm:flex-col sm:items-end">
                <Quantity
                  name={name}
                  value={line.quantity}
                  onChange={(quantity) =>
                    updateCart({ type: "setQuantity", ...target, quantity })
                  }
                />
                <p className="font-semibold">{formatMoney(line.total)}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <OrderSummary totals={cartTotals(detailed)}>
        <Link href="/checkout/" className="button mt-6 w-full">
          Check out
        </Link>
      </OrderSummary>
    </div>
  );
}
