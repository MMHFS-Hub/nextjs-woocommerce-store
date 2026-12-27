import type { CartTotals, DetailedLine } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { OWN } from "@/lib/pot/own";
import { LinePicture } from "./line-picture";

type Props = {
  totals: CartTotals;
  /** Shows what is in the cart, on pages where nothing else does. */
  lines?: DetailedLine[];
  children?: React.ReactNode;
};

export function OrderSummary({ totals, lines, children }: Props) {
  return (
    <section
      aria-label="Order summary"
      className="bg-[#f3f0eb] p-6 sm:p-8 lg:sticky lg:top-8"
    >
      {lines && (
        <ul className="mb-6 grid gap-4 border-b border-black/15 pb-6">
          {lines.map((line) => (
            <li
              key={`${line.slug}-${line.colourId}`}
              className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-4"
            >
              <LinePicture
                name=""
                image={line.colour.image}
                own={
                  line.slug === OWN ? line.colour.pieces?.[0].pot : undefined
                }
              />
              <p className="leading-snug">
                <span className="font-semibold">{line.product.name}</span>
                <span className="block text-muted">
                  {line.colour.name}
                  {line.quantity > 1 && `, ${line.quantity} pieces`}
                </span>
              </p>
              <p>{formatMoney(line.total)}</p>
            </li>
          ))}
        </ul>
      )}

      <dl className="grid grid-cols-[1fr_auto] gap-y-3 [&_dd]:text-right">
        <dt>
          {totals.count} {totals.count === 1 ? "item" : "items"}
        </dt>
        <dd>{formatMoney(totals.subtotal)}</dd>
        <dt>Delivery</dt>
        <dd>{totals.delivery === 0 ? "Free" : formatMoney(totals.delivery)}</dd>
        <dt className="border-t border-black/15 pt-4 text-xl font-semibold">
          Total
        </dt>
        <dd className="border-t border-black/15 pt-4 text-xl font-semibold">
          {formatMoney(totals.total)}
        </dd>
      </dl>

      {totals.untilFreeDelivery > 0 && (
        <p className="mt-4 text-muted">
          Add {formatMoney(totals.untilFreeDelivery)} more for free delivery.
        </p>
      )}

      {children}
    </section>
  );
}
