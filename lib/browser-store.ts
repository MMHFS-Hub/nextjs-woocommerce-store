"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  cartReducer,
  parseCart,
  type CartAction,
  type DetailedLine,
} from "./cart";
import { OWN } from "./pot/own";

const CART_KEY = "mitti-cart";
const ORDER_KEY = "mitti-order";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Keeps two open tabs in step with each other.
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Storage can be switched off in a browser. The shop then still works. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }

  listeners.forEach((listener) => listener());
}

function useStoredText(key: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    // On the server nothing is known yet. undefined means "still loading".
    () => undefined,
  );
}

export function useCart() {
  const text = useStoredText(CART_KEY);
  const lines = useMemo(() => parseCart(text ?? null), [text]);

  return { lines, isLoading: text === undefined };
}

export function updateCart(action: CartAction) {
  const lines = cartReducer(parseCart(read(CART_KEY)), action);
  write(CART_KEY, JSON.stringify(lines));
}

export type Order = {
  number: string;
  name: string;
  email: string;
  total: number;
  lines: OrderLine[];
};

export type OrderLine = {
  name: string;
  colour: string;
  image: string;
  quantity: number;
  total: number;
  /** The design of a piece that the customer made on the wheel. */
  design?: string;
};

export function saveOrder(order: Omit<Order, "lines">, lines: DetailedLine[]) {
  const saved: Order = {
    ...order,
    lines: lines.map((line) => ({
      name: line.product.name,
      colour: line.colour.name,
      image: line.colour.image,
      design: line.slug === OWN ? line.colourId : undefined,
      quantity: line.quantity,
      total: line.total,
    })),
  };

  write(ORDER_KEY, JSON.stringify(saved));
}

export function useLastOrder() {
  const text = useStoredText(ORDER_KEY);
  const order = useMemo(
    () => (text ? (JSON.parse(text) as Order) : null),
    [text],
  );

  return { order, isLoading: text === undefined };
}
