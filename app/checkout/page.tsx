import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout-view";
import { getProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  return (
    <div className="page pt-8 pb-28">
      <h1 className="text-4xl lg:text-5xl">Checkout</h1>
      <CheckoutView products={await getProducts()} />
    </div>
  );
}
