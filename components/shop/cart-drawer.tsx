"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { updateCart, useCart } from "@/lib/browser-store";
import { cartTotals, detailLines, FREE_DELIVERY_FROM } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { show, usePanel } from "@/lib/panels";
import type { Product } from "@/lib/types";
import { Photo } from "../photo";
import { CloseIcon } from "../site/icons";
import { CartLines } from "./cart-lines";
import { PanelDialog } from "./dialog";

export function CartDrawer({ products }: { products: Product[] }) {
  const path = usePathname();
  const open = usePanel() === "cart";
  const { lines } = useCart();
  const detailed = detailLines(lines, products);
  const totals = cartTotals(detailed);

  // A link in the panel was followed.
  useEffect(() => show(null), [path]);

  const inCart = new Set(detailed.map(({ slug }) => slug));
  const more = products
    .filter(({ slug, inStock }) => inStock && !inCart.has(slug))
    .slice(0, 2);

  return (
    <PanelDialog panel="cart" name="Cart" className="drawer">
      {open && (
        <>
          <div className="flex items-center justify-between px-(--side) pt-4 pb-3">
            <h2 className="text-2xl font-[540] tracking-[-0.02em]">
              Cart
              {totals.count > 0 && (
                <span className="text-muted"> {totals.count}</span>
              )}
            </h2>
            <button
              type="button"
              aria-label="Close the cart"
              onClick={() => show(null)}
              className="icon-button -mr-3"
            >
              <CloseIcon />
            </button>
          </div>

          {detailed.length === 0 ? (
            <div className="px-(--side) pb-6">
              <p className="text-muted">
                Your cart is empty. These two are a good start.
              </p>
            </div>
          ) : (
            <Progress until={totals.untilFreeDelivery} />
          )}

          <div className="flex-1 overflow-y-auto overscroll-contain px-(--side)">
            <CartLines lines={detailed} />
            {more.length > 0 && (
              <section className="py-5">
                <h3 className="font-semibold">
                  {detailed.length ? "Goes well with it" : "From the shop"}
                </h3>
                <ul className="mt-3 grid grid-cols-2 gap-3">
                  {more.map((product) => (
                    <li key={product.slug}>
                      <Extra product={product} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {detailed.length > 0 && (
            <div className="border-t border-line px-(--side) py-5">
              <dl className="grid grid-cols-[1fr_auto] gap-y-1">
                <dt className="text-muted">Delivery</dt>
                <dd className="text-right">
                  {totals.delivery === 0
                    ? "Free"
                    : formatMoney(totals.delivery)}
                </dd>
                <dt className="name">Total</dt>
                <dd className="name text-right">{formatMoney(totals.total)}</dd>
              </dl>
              <div className="mt-4 grid grid-cols-[auto_1fr] gap-3">
                <Link href="/cart/" className="button button-line">
                  View cart
                </Link>
                <Link href="/checkout/" className="button">
                  Check out
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </PanelDialog>
  );
}

export function Progress({ until }: { until: number }) {
  const share = Math.max(0.04, 1 - until / FREE_DELIVERY_FROM);

  return (
    <div className="px-(--side) pb-4" role="status">
      <p>
        {until > 0
          ? `${formatMoney(until)} more and the delivery is free.`
          : "The delivery is free."}
      </p>
      <div className="mt-2 h-1 rounded-full bg-line" aria-hidden>
        <div
          className="h-full origin-left rounded-full bg-deep transition-transform duration-500"
          style={{ transform: `scaleX(${share})` }}
        />
      </div>
    </div>
  );
}

function Extra({ product }: { product: Product }) {
  const [colour] = product.colours;

  return (
    <div className="relative">
      <Link
        href={`/products/${product.slug}/`}
        className="group block"
        data-glaze={colour.glaze}
      >
        <Photo
          src={colour.image}
          alt={`${product.name} in ${colour.name.toLowerCase()}`}
          width={400}
          height={400}
          className="aspect-square w-full bg-(--face) object-cover"
        />
        <span className="mt-2 block leading-tight font-medium underline-offset-4 group-hover:underline">
          {product.name}
        </span>
      </Link>
      <p className="mt-1 flex items-baseline justify-between">
        {formatMoney(product.price)}
        <button
          type="button"
          onClick={() =>
            updateCart({
              type: "add",
              slug: product.slug,
              colourId: colour.id,
              quantity: 1,
            })
          }
          className="plain-link"
          aria-label={`Add ${product.name} to the cart`}
        >
          Add
        </button>
      </p>
    </div>
  );
}
