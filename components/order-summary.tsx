import type { CartTotals } from "@/lib/cart";
import { formatMoney } from "@/lib/money";

type Props = { totals: CartTotals; children?: React.ReactNode };

export function OrderSummary({ totals, children }: Props) {
  return (
    <section
      aria-label="Order summary"
      className="bg-[#f1f0ea] p-6 sm:p-8 lg:sticky lg:top-8"
    >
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
