export const CHECKOUT_FIELDS = [
  "name",
  "email",
  "address",
  "city",
  "postcode",
  "country",
] as const;

export type CheckoutField = (typeof CHECKOUT_FIELDS)[number];
export type CheckoutForm = Record<CheckoutField, string>;
export type CheckoutErrors = Partial<Record<CheckoutField, string>>;

const MISSING: Record<CheckoutField, string> = {
  name: "Enter the name for the delivery.",
  email: "Enter your email address.",
  address: "Enter the street and house number.",
  city: "Enter the town or city.",
  postcode: "Enter the postcode.",
  country: "Enter the country.",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Returns one message for each field that needs a change. */
export function validateCheckout(form: CheckoutForm): CheckoutErrors {
  const errors: CheckoutErrors = {};

  for (const field of CHECKOUT_FIELDS) {
    if (!form[field].trim()) errors[field] = MISSING[field];
  }

  if (!errors.email && !EMAIL.test(form.email.trim())) {
    errors.email = "Check the email address, for example name@example.com.";
  }

  return errors;
}

/** "M-7F3K9Q": short, and without letters that look like numbers. */
export function createOrderNumber(random: () => number = Math.random): string {
  const letters = "ACDEFGHJKLMNPQRTUVWXYZ34679";

  const code = Array.from(
    { length: 6 },
    () => letters[Math.floor(random() * letters.length)],
  );

  return `M-${code.join("")}`;
}
