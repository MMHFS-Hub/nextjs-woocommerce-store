import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const [first, second] = product.colours;

  return (
    <Link href={`/products/${product.slug}/`} className="group block">
      <ViewTransition name={`piece-${product.slug}`}>
        <div className="relative aspect-square overflow-hidden bg-wall">
          <Image
            src={first.image}
            alt={`${product.name} in ${first.name.toLowerCase()}`}
            width={900}
            height={900}
            className="size-full object-cover"
          />
          {second && (
            <Image
              src={second.image}
              alt=""
              width={900}
              height={900}
              className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}
        </div>
      </ViewTransition>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-lg underline-offset-4 group-hover:underline sm:text-xl">
          {product.name}
        </h3>
        <p>{formatMoney(product.price)}</p>
      </div>

      <p className="mt-2 flex items-center gap-1.5">
        <span className="sr-only">
          Colours: {product.colours.map((colour) => colour.name).join(", ")}
        </span>
        {product.colours.map((colour) => (
          <span
            key={colour.id}
            aria-hidden
            className="size-4 rounded-full border border-black/15"
            style={{ background: colour.hex }}
          />
        ))}
      </p>
    </Link>
  );
}
