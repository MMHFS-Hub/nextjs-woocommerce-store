"use client";

import Link from "next/link";
import { useCart } from "@/lib/browser-store";

export function CartLink() {
  const { lines } = useCart();
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <Link
      href="/cart/"
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="flex items-center gap-2 hover:underline"
    >
      Cart
      <span
        aria-hidden
        className="grid h-7 min-w-7 place-items-center rounded-full bg-leaf px-2 text-sm font-semibold text-white"
      >
        {count}
      </span>
    </Link>
  );
}
