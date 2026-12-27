import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout-view";
import { getProducts } from "@/lib/catalog";
import { edge } from "@/lib/edge";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  return (
    <div className="page pb-(--block)">
      <h1 className="title py-(--block)" style={edge("Checkout")}>
        Checkout
      </h1>
      <CheckoutView products={await getProducts()} />
    </div>
  );
}
