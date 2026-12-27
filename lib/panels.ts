"use client";

import { useSyncExternalStore } from "react";

export type Panel = "cart" | "search" | null;

const listeners = new Set<() => void>();
let open: Panel = null;

/** Opens the cart or the search from anywhere. Only one of them is open at a time. */
export function show(panel: Panel) {
  if (open === panel) return;
  open = panel;
  listeners.forEach((listener) => listener());
}

export const usePanel = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open,
    () => null,
  );
