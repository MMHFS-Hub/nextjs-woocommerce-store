"use client";

import Link from "next/link";
import { useCart } from "@/lib/browser-store";
import { cartTotals, detailLines } from "@/lib/cart";
import type { Product } from "@/lib/types";
import { OrderSummary } from "./order-summary";
import { CartLines } from "./shop/cart-lines";

export function EmptyCart() {
  return (
    <div className="border-t border-ink pt-6">
      <p className="text-xl font-semibold">Your cart is empty</p>
      <p className="mt-1">
        Pick a piece from the shop and it will wait for you here.
      </p>
      <Link href="/shop/all/" className="button mt-6">
        Go to the shop
      </Link>
    </div>
  );
}

export function CartView({ products }: { products: Product[] }) {
  const { lines, isLoading } = useCart();
  if (isLoading) return <div className="min-h-96" />;

  const detailed = detailLines(lines, products);
  if (detailed.length === 0) return <EmptyCart />;

  return (
    <div className="columns-shop">
      <div className="border-y border-ink">
        <CartLines lines={detailed} />
      </div>
      <OrderSummary totals={cartTotals(detailed)}>
        <Link href="/checkout/" className="button mt-6 w-full">
          Check out
        </Link>
      </OrderSummary>
    </div>
  );
}
