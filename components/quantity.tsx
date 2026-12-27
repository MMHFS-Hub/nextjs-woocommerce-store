"use client";

import { MAX_QUANTITY } from "@/lib/cart";

type Props = {
  value: number;
  min?: number;
  name: string;
  /** As high as the button next to it. */
  large?: boolean;
  onChange: (value: number) => void;
};

export function Quantity({ value, min = 1, name, large, onChange }: Props) {
  const step = `grid cursor-pointer place-items-center rounded-full text-lg leading-none hover:bg-ink/8 disabled:cursor-not-allowed disabled:opacity-30 ${large ? "size-[3.125rem]" : "size-9"}`;

  return (
    <div
      role="group"
      aria-label={`Quantity of ${name}`}
      className="inline-flex items-center rounded-full border border-[#949b97]"
    >
      <button
        type="button"
        aria-label="One less"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className={step}
      >
        −
      </button>
      <output className="w-6 text-center font-semibold">{value}</output>
      <button
        type="button"
        aria-label="One more"
        disabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
        className={step}
      >
        +
      </button>
    </div>
  );
}
