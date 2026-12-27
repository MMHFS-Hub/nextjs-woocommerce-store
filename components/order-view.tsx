"use client";

import Link from "next/link";
import { useLastOrder } from "@/lib/browser-store";
import { formatMoney } from "@/lib/money";
import { decodePot } from "@/lib/pot/code";
import { LinePicture } from "./line-picture";
import { Worksheet } from "./pot/worksheet";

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

  const lines = order.lines.map((line) => ({
    ...line,
    own: decodePot(line.design ?? "") ?? undefined,
  }));
  const own = lines.filter((line) => line.own);

  return (
    <>
      <h1 className="text-4xl lg:text-5xl">Thank you, {order.name}</h1>
      <p className="mt-5 max-w-2xl text-lg">
        Order <strong>{order.number}</strong> is placed. In a real store, the
        confirmation now goes to {order.email}.
      </p>

      <table className="mt-10 w-full max-w-3xl border-t border-line text-left">
        <caption className="sr-only">Your order</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Picture</th>
            <th scope="col">Piece</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={i} className="border-b border-line">
              <td className="w-20 py-4 sm:w-24">
                <LinePicture name="" image={line.image} own={line.own} />
              </td>
              <th scope="row" className="px-5 py-4 font-normal">
                {line.quantity} × {line.name}
                <span className="block text-muted">{line.colour}</span>
              </th>
              <td className="py-4 text-right">{formatMoney(line.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="text-xl font-semibold">
            <th scope="row" colSpan={2} className="py-5">
              Total with delivery
            </th>
            <td className="py-5 text-right">{formatMoney(order.total)}</td>
          </tr>
        </tfoot>
      </table>

      {own.length > 0 && (
        <section className="mt-14 max-w-5xl">
          <h2 className="text-3xl lg:text-4xl">What the potter gets</h2>
          <p className="mt-4 max-w-2xl">
            The order carries your whole design. Clay shrinks while it dries and
            burns, so the potter throws your piece a little larger.
          </p>
          <div className="mt-8 grid gap-6">
            {own.map((line, i) => (
              <Worksheet key={i} pot={line.own!} quantity={line.quantity} />
            ))}
          </div>
        </section>
      )}

      <Link href="/" className="button mt-10">
        Back to the shop
      </Link>
    </>
  );
}
