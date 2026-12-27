"use client";

import Link from "next/link";
import { useLastOrder } from "@/lib/browser-store";
import { formatMoney } from "@/lib/money";

export function OrderView() {
  const { order, isLoading } = useLastOrder();

  if (isLoading) return <div className="min-h-96" />;

  if (!order) {
    return (
      <>
        <h1 className="text-4xl lg:text-5xl">No order yet</h1>
        <p className="mt-4 text-lg">Your last order will show here.</p>
        <Link href="/#collection" className="button mt-8">
          See the collection
        </Link>
      </>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-4xl lg:text-5xl">Thank you, {order.name}</h1>
      <p className="mt-5 text-lg">
        Order <strong>{order.number}</strong> is placed. In a real store, the
        confirmation now goes to {order.email}.
      </p>

      <table className="mt-10 w-full border-t border-line text-left">
        <caption className="sr-only">Your order</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Piece</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        <tbody>
          {order.lines.map((line) => (
            <tr
              key={`${line.name}-${line.colour}`}
              className="border-b border-line"
            >
              <th scope="row" className="py-4 pr-4 font-normal">
                {line.quantity} × {line.name}
                <span className="text-muted">
                  , {line.colour.toLowerCase()}
                </span>
              </th>
              <td className="py-4 text-right">{formatMoney(line.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="text-xl font-semibold">
            <th scope="row" className="py-5">
              Total with delivery
            </th>
            <td className="py-5 text-right">{formatMoney(order.total)}</td>
          </tr>
        </tfoot>
      </table>

      <Link href="/" className="button mt-6">
        Back to the shop
      </Link>
    </div>
  );
}
