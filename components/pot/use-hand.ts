"use client";

import { useCallback, useRef } from "react";

export type Hand = { x: number; y: number; on: boolean; hint?: boolean } | null;

/** Moves the ring that stands for the fingers, without drawing the page again. */
export function useHand() {
  const ring = useRef<HTMLDivElement>(null);
  const move = useCallback((at: Hand) => {
    const el = ring.current;
    if (!el) return;
    el.dataset.shown = String(at !== null);
    if (!at) return;
    el.dataset.on = String(at.on);
    el.dataset.hint = String(at.hint === true);
    el.style.translate = `${at.x}px ${at.y}px`;
  }, []);
  return [ring, move] as const;
}
