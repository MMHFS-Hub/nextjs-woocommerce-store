import type { CartTotals, DetailedLine } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { CartLines } from "./shop/cart-lines";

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
      className="bg-tint p-6 lg:sticky lg:top-6"
    >
      {lines && (
        <div className="-mt-4 mb-4 border-b border-ink/15">
          <CartLines lines={lines} fixed />
        </div>
      )}

      <dl className="grid grid-cols-[1fr_auto] gap-y-2 [&_dd]:text-right">
        <dt>
          {totals.count} {totals.count === 1 ? "piece" : "pieces"}
        </dt>
        <dd>{formatMoney(totals.subtotal)}</dd>
        <dt>Delivery</dt>
        <dd>{totals.delivery === 0 ? "Free" : formatMoney(totals.delivery)}</dd>
        <dt className="mt-2 border-t border-ink/15 pt-4 text-xl font-semibold">
          Total
        </dt>
        <dd className="mt-2 border-t border-ink/15 pt-4 text-xl font-semibold">
          {formatMoney(totals.total)}
        </dd>
      </dl>

      {totals.untilFreeDelivery > 0 && (
        <p className="small mt-3">
          {formatMoney(totals.untilFreeDelivery)} more and the delivery is free.
        </p>
      )}

      {children}
    </section>
  );
}
