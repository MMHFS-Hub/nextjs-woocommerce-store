"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { radiusAt } from "@/lib/pot/pot";
import type { Piece } from "@/lib/types";
import type { PotScene } from "@/kiln/scene";

type Sizes = { high: Line; wide: Line } | null;
type Line = { from: [number, number]; to: [number, number]; text: string };

const cm = (mm: number) => `${Math.round(mm / 10)} cm`;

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
  const beside = high + Math.max(16, tall * 0.1);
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
}: {
  image: string;
  alt: string;
  pieces?: Piece[];
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PotScene | null>(null);
  const [ready, setReady] = useState(false);
  const [sizes, setSizes] = useState<Sizes>(null);
  const [turned, setTurned] = useState(false);
  const shown = useRef(pieces);

  useEffect(() => {
    if (!pieces) return;
    let gone = false;
    let made: PotScene | null = null;
    void import("@/kiln/scene")
      .then(({ PotScene }) => {
        if (gone || !canvas.current) return;
        const still = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        made = new PotScene(canvas.current, {
          wheel: false,
          still,
          onTouch: () => {
            setTurned(true);
            setSizes(null);
          },
        });
        made.setPieces(shown.current ?? pieces, { jump: true });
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
    if (!pieces || shown.current === pieces) return;
    shown.current = pieces;
    scene.current?.pour(pieces);
  }, [pieces]);

  const showSizes = () => {
    if (!scene.current || !pieces) return;
    setSizes((now) => (now ? null : measure(scene.current!, pieces)));
  };

  return (
    <div className="relative aspect-square w-full overflow-hidden bg-wall">
      <Image
        src={image}
        alt={alt}
        width={900}
        height={900}
        priority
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
              className="pointer-events-none absolute inset-0 size-full text-ink"
              aria-hidden
            >
              <Measure {...sizes.high} upright />
              <Measure {...sizes.wide} />
            </svg>
          )}
          {ready && (
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-5">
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
