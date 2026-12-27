import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  return (
    <div className="page pt-8 pb-28">
      <h1 className="text-4xl lg:text-5xl">Your cart</h1>
      <CartView products={await getProducts()} />
    </div>
  );
}
