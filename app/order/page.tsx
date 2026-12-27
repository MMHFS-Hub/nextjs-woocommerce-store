import type { Metadata } from "next";
import { OrderView } from "@/components/order-view";

export const metadata: Metadata = { title: "Order placed" };

export default function OrderPage() {
  return (
    <div className="page pt-8 pb-28">
      <OrderView />
    </div>
  );
}
