"use client";

import { MAX_QUANTITY } from "@/lib/cart";

type Props = {
  value: number;
  min?: number;
  name: string;
  onChange: (value: number) => void;
};

const step =
  "grid size-12 cursor-pointer place-items-center text-xl hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30";

export function Quantity({ value, min = 1, name, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label={`Quantity of ${name}`}
      className="inline-flex items-center rounded-md border border-[#8d9284]"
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
      <output className="w-9 text-center font-semibold">{value}</output>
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
