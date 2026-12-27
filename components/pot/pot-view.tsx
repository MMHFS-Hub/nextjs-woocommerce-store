"use client";

import { useEffect, useRef, useState } from "react";
import { cm } from "@/lib/pot/own";
import { radiusAt } from "@/lib/pot/pot";
import type { Piece, View } from "@/lib/types";
import type { PotScene } from "@/kiln/scene";
import { Photo } from "../photo";

type Sizes = { high: Line; wide: Line } | null;
type Line = { from: [number, number]; to: [number, number]; text: string };

/** Two measuring lines beside the pieces, as the camera sees them. */
function measure(scene: PotScene, pieces: Piece[]): Sizes {
  const tall = Math.max(
    ...pieces.map(({ pot, lift = 0 }) => pot.height + lift),
  );
  let low = Infinity;
  let high = -Infinity;
  for (const { pot, at = [0, 0] } of pieces) {
    const r = Math.max(
      ...Array.from({ length: 33 }, (_, i) => radiusAt(pot.radii, i / 32)),
    );
    low = Math.min(low, at[0] - r);
    high = Math.max(high, at[0] + r);
  }
  const held = pieces.some(({ pot }) => pot.handle) ? tall * 0.36 : 0;
  const beside = high + held + Math.max(16, tall * 0.1);
  const [x0, y0] = scene.project(beside, 0, 0);
  const [x1, y1] = scene.project(beside, tall, 0);
  const front = Math.max(...pieces.map(({ pot }) => pot.radii[0])) + 14;
  const [x2, y2] = scene.project(low, 0, front);
  const [x3, y3] = scene.project(high, 0, front);
  return {
    high: {
      from: [(x0 + x1) / 2, y0],
      to: [(x0 + x1) / 2, y1],
      text: cm(tall),
    },
    wide: { from: [x2, y2 + 14], to: [x3, y3 + 14], text: cm(high - low) },
  };
}

function Measure({ from, to, text, upright }: Line & { upright?: boolean }) {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const end = upright ? "h10m-5 0" : "v10m0-5";
  const start = upright ? "m-5 0" : "m0-5";
  return (
    <g>
      <path
        d={`M${x0} ${y0}${start}${end}M${x1} ${y1}${start}${end}M${x0} ${y0}L${x1} ${y1}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <text
        x={upright ? (x0 + x1) / 2 + 12 : (x0 + x1) / 2}
        y={upright ? (y0 + y1) / 2 + 5 : (y0 + y1) / 2 + 24}
        textAnchor={upright ? "start" : "middle"}
        className="fill-current font-semibold"
      >
        {text}
      </text>
    </g>
  );
}

/**
 * The picture of a product, which becomes the product itself: once the 3D view is
 * ready it takes over at the same size and light, and can be turned.
 */
export function PotView({
  image,
  alt,
  pieces,
  view,
}: {
  image: string;
  alt: string;
  pieces?: Piece[];
  view?: View;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PotScene | null>(null);
  const [ready, setReady] = useState(false);
  const [sizes, setSizes] = useState<Sizes>(null);
  const [turned, setTurned] = useState(false);
  const shown = useRef({ pieces, view, plate: `${image}-plate` });

  useEffect(() => {
    if (!pieces) return;
    let gone = false;
    let made: PotScene | null = null;
    void import("@/kiln/scene")
      .then(async ({ PotScene }) => {
        if (gone || !canvas.current) return;
        const still = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        made = new PotScene(canvas.current, {
          wheel: false,
          still,
          plate: shown.current.plate,
          onTouch: () => {
            setTurned(true);
            setSizes(null);
          },
        });
        await made.ready;
        if (gone) return;
        const now = shown.current;
        made.setPieces(now.pieces ?? pieces, { jump: true, view: now.view });
        void made.setPlate(now.plate);
        // Let the shadow settle before the picture is replaced.
        for (let i = 0; i < 6; i++) made.step(0.016);
        made.start();
        scene.current = made;
        setReady(true);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
      scene.current = null;
      made?.dispose();
    };
    // The scene is made once. New colours are poured over it below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!pieces || shown.current.pieces === pieces) return;
    shown.current = { pieces, view, plate: `${image}-plate` };
    scene.current?.pour(pieces, view);
    void scene.current?.setPlate(shown.current.plate);
  }, [pieces, view, image]);

  const showSizes = () => {
    if (!scene.current || !pieces) return;
    setSizes((now) => (now ? null : measure(scene.current!, pieces)));
  };

  return (
    <div className="relative overflow-hidden bg-(--face) text-(--text)">
      <Photo
        first
        src={image}
        alt={alt}
        width={1000}
        height={1250}
        className="absolute inset-0 size-full object-cover"
      />
      {pieces && (
        <>
          <canvas
            ref={canvas}
            tabIndex={ready ? 0 : -1}
            role="img"
            aria-label={`${alt}, in 3D. Turn it with the arrow keys.`}
            onKeyDown={(event) => {
              const step = {
                ArrowLeft: [-0.25, 0],
                ArrowRight: [0.25, 0],
                ArrowUp: [0, 0.12],
                ArrowDown: [0, -0.12],
              }[event.key];
              if (!step) return;
              event.preventDefault();
              setSizes(null);
              scene.current?.look(step[0], step[1]);
            }}
            className={`absolute inset-0 size-full cursor-grab touch-pan-y transition-opacity duration-500 active:cursor-grabbing ${ready ? "opacity-100" : "opacity-0"}`}
          />
          {sizes && (
            <svg
              className="pointer-events-none absolute inset-0 size-full"
              aria-hidden
            >
              <Measure {...sizes.high} upright />
              <Measure {...sizes.wide} />
            </svg>
          )}
          {ready && (
            <div className="page absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 pb-5">
              <p
                className={`transition-opacity duration-300 ${turned ? "opacity-0" : "opacity-100"}`}
              >
                Drag to turn it
              </p>
              <button
                type="button"
                aria-pressed={sizes !== null}
                onClick={showSizes}
                className="cursor-pointer underline-offset-4 hover:underline aria-pressed:font-semibold"
              >
                {sizes ? "Hide the size" : "Show the size"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
