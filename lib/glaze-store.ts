"use client";

import { useSyncExternalStore } from "react";
import type { GlazeId } from "./pot/glazes";

export const FIRST_GLAZE: GlazeId = "sea";

const listeners = new Set<() => void>();
let current: GlazeId = FIRST_GLAZE;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The glaze that colours the shop at the moment. */
export const useGlaze = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => FIRST_GLAZE,
  );

/** Dips the whole shop: header, buttons, footer and the bar of a phone's browser. */
export function dip(glaze: GlazeId) {
  if (glaze === current) return;
  current = glaze;
  const root = document.documentElement;
  root.dataset.glaze = glaze;
  const probe = document.createElement("i");
  probe.dataset.glaze = glaze;
  root.append(probe);
  const wall = getComputedStyle(probe).getPropertyValue("--wall").trim();
  probe.remove();
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", wall);
  listeners.forEach((listener) => listener());
}
