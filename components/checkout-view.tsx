"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { saveOrder, updateCart, useCart } from "@/lib/browser-store";
import { cartTotals, detailLines } from "@/lib/cart";
import {
  CHECKOUT_FIELDS,
  createOrderNumber,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutField,
  type CheckoutForm,
} from "@/lib/checkout";
import type { Product } from "@/lib/types";
import { EmptyCart } from "./cart-view";
import { OrderSummary } from "./order-summary";

const INPUTS: Record<
  CheckoutField,
  { label: string; autoComplete: string; type?: string; half?: boolean }
> = {
  name: { label: "Full name", autoComplete: "name" },
  email: { label: "Email", autoComplete: "email", type: "email" },
  address: { label: "Street and number", autoComplete: "street-address" },
  city: { label: "Town or city", autoComplete: "address-level2", half: true },
  postcode: { label: "Postcode", autoComplete: "postal-code", half: true },
  country: { label: "Country", autoComplete: "country-name" },
};

export function CheckoutView({ products }: { products: Product[] }) {
  const router = useRouter();
  const { lines, isLoading } = useCart();
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [isPlaced, setIsPlaced] = useState(false);

  const detailed = detailLines(lines, products);

  if (isLoading || isPlaced) return <div className="min-h-96" />;
  if (detailed.length === 0) return <EmptyCart />;

  const totals = cartTotals(detailed);

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const form = Object.fromEntries(
      CHECKOUT_FIELDS.map((field) => [field, String(data.get(field) ?? "")]),
    ) as CheckoutForm;

    const found = validateCheckout(form);
    setErrors(found);

    const firstError = CHECKOUT_FIELDS.find((field) => found[field]);
    if (firstError) {
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${firstError}"]`)
        ?.focus();
      return;
    }

    // A real shop sends the order to its server and takes the payment here.
    setIsPlaced(true);
    saveOrder(
      {
        number: createOrderNumber(),
        name: form.name.trim(),
        email: form.email.trim(),
        total: totals.total,
      },
      detailed,
    );
    updateCart({ type: "clear" });
    router.push("/order/");
  }

  return (
    <div className="columns-shop">
      <form
        id="checkout"
        noValidate
        onSubmit={placeOrder}
        className="grid gap-x-4 gap-y-4 border-t border-ink pt-6 sm:grid-cols-2"
      >
        <h2 className="text-2xl font-[520] tracking-[-0.02em] sm:col-span-2">
          Where should it go?
        </h2>

        {CHECKOUT_FIELDS.map((field) => {
          const { label, autoComplete, type = "text", half } = INPUTS[field];
          const error = errors[field];

          return (
            <div key={field} className={half ? undefined : "sm:col-span-2"}>
              <label htmlFor={field} className="mb-1.5 block font-medium">
                {label}
              </label>
              <input
                id={field}
                name={field}
                type={type}
                autoComplete={autoComplete}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${field}-error` : undefined}
                className="field"
              />
              {error && (
                <p id={`${field}-error`} className="mt-1.5 text-alarm">
                  {error}
                </p>
              )}
            </div>
          );
        })}
      </form>

      <OrderSummary totals={totals} lines={detailed}>
        <button type="submit" form="checkout" className="button mt-6 w-full">
          Place demo order
        </button>
        <p className="small mt-4">
          This is a demo. No payment is taken, and your details stay in this
          browser.
        </p>
      </OrderSummary>
    </div>
  );
}
