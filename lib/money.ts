const formatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: process.env.NEXT_PUBLIC_CURRENCY || "USD",
  trailingZeroDisplay: "stripIfInteger",
});

/** 6400 -> "$64", 6450 -> "$64.50" */
export function formatMoney(cents: number): string {
  return formatter.format(cents / 100);
}
