"use client";

import Link from "next/link";
import { useLastOrder } from "@/lib/browser-store";
import { edge } from "@/lib/edge";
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
        <h1 className="title" style={edge("No")}>
          No order yet
        </h1>
        <p className="lead mt-4">Your last order will show here.</p>
        <Link href="/shop/all/" className="button mt-6">
          Go to the shop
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
      <div className="columns-shop">
        <div>
          <h1 className="title" style={edge("Thank")}>
            Thank you, {order.name}
          </h1>
          <p className="lead mt-4 max-w-[36rem]">
            Order <strong>{order.number}</strong> is placed. In a real store,
            the confirmation now goes to {order.email}.
          </p>
          <Link href="/shop/all/" className="button mt-6">
            Back to the shop
          </Link>
        </div>

        <table className="w-full bg-tint text-left">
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
              <tr key={i} className="border-b border-ink/15 align-top">
                <td className="w-[7rem] py-4 pl-6">
                  <LinePicture name="" image={line.image} own={line.own} />
                </td>
                <th scope="row" className="px-4 py-4 font-semibold">
                  {line.name}
                  <span className="block font-normal text-muted">
                    {line.colour}
                    {line.quantity > 1 && `, ${line.quantity} pieces`}
                  </span>
                </th>
                <td className="py-4 pr-6 text-right font-semibold">
                  {formatMoney(line.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="text-xl font-semibold">
              <th scope="row" colSpan={2} className="py-5 pl-6">
                Total with delivery
              </th>
              <td className="py-5 pr-6 text-right">
                {formatMoney(order.total)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {own.length > 0 && (
        <section className="mt-(--block)">
          <h2 className="text-2xl font-[520] tracking-[-0.02em]">
            What the potter gets
          </h2>
          <p className="mt-2 max-w-[36rem]">
            The order carries your whole design. Clay shrinks while it dries and
            burns, so the potter throws your piece a little larger.
          </p>
          <div className="mt-5 grid gap-5">
            {own.map((line, i) => (
              <Worksheet key={i} pot={line.own!} quantity={line.quantity} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
