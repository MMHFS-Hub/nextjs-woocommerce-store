import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { getProducts } from "@/lib/catalog";
import { edge } from "@/lib/edge";

export const metadata: Metadata = { title: "Cart" };

export default async function CartPage() {
  return (
    <div className="page pb-(--block)">
      <h1 className="title py-(--block)" style={edge("Your")}>
        Your cart
      </h1>
      <CartView products={await getProducts()} />
    </div>
  );
}
