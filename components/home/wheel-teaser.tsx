"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { edge } from "@/lib/edge";
import { FIRST_GLAZE, useGlaze } from "@/lib/glaze-store";
import { holdsText, sizeText, wheelLink } from "@/lib/pot/own";
import { priceOf, type Pot } from "@/lib/pot/pot";
import { formatMoney } from "@/lib/money";
import { SHAPES } from "@/lib/pot/shapes";
import { LUMPS } from "@/lib/pot/wheel";
import type { PotScene } from "@/kiln/scene";
import { Photo } from "../photo";
import { useHand } from "../pot/use-hand";

const LUMP: Pot = {
  height: LUMPS[1].clay.height,
  radii: [...LUMPS[1].clay.radii],
  glaze: "sea",
  dip: { glaze: "chalk", depth: 0.42 },
  handle: false,
};
const GOAL: Pot = { ...LUMP, ...SHAPES.vase, height: 214, handle: false };

const STEPS = [
  { name: "Shape", text: "Press the wall in or out and pull the rim up." },
  { name: "Glaze", text: "Dip it in one glaze, or in two." },
  { name: "Fire", text: "At 1,240\u00a0°C the powder melts into glass." },
];

/** Wet clay on a turning wheel, in the middle of the page. It can be shaped right here. */
export function WheelTeaser() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ring, moveRing] = useHand();
  const [pot, setPot] = useState<Pot | null>(null);
  const [ready, setReady] = useState(false);
  const stage = useRef<PotScene | null>(null);
  const glaze = useGlaze();

  // The paper under the wheel has the colour of the shop.
  useEffect(() => {
    if (ready) void stage.current?.setPlate(asset(`/scenes/plate-${glaze}`));
  }, [glaze, ready]);

  useEffect(() => {
    const view = canvas.current;
    if (!view) return;
    let gone = false;
    let made: PotScene | null = null;
    const begin = async () => {
      const { PotScene } = await import("@/kiln/scene");
      if (gone) return;
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      let own = false;
      const scene = new PotScene(view, {
        wheel: true,
        still,
        distance: 1120,
        plate: asset(`/scenes/plate-${FIRST_GLAZE}`),
        onHand: moveRing,
        onTouch: () => {
          own = true;
        },
        onClay: (clay) => own && setPot({ ...LUMP, ...clay }),
      });
      made = scene;
      stage.current = scene;
      scene.phase("clay", { jump: true });
      scene.setClay(still ? GOAL : LUMP, { jump: true });
      await scene.ready;
      if (gone) return;
      scene.start();
      setReady(true);
      if (still) return;
      await new Promise((done) => setTimeout(done, 500));
      if (!gone && !own) await scene.shape(GOAL, 4.2, false);
      if (!gone && !own) scene.beckon();
    };
    // The wheel starts when a visitor comes near it.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        // Without WebGL the photo stays.
        begin().catch(() => undefined);
      },
      { rootMargin: "30% 0px" },
    );
    near.observe(view);
    return () => {
      gone = true;
      near.disconnect();
      stage.current = null;
      made?.dispose();
    };
  }, [moveRing]);

  return (
    <section className="halves bg-deep text-paper" aria-labelledby="own">
      <div className="half-picture">
        <Photo
          src={asset("/scenes/wheel")}
          alt="Wet clay on a potter's wheel"
          width={1600}
          height={1000}
        />
        <canvas
          ref={canvas}
          role="img"
          aria-label="Clay on a turning potter's wheel. Drag its wall to shape it."
          className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <div ref={ring} data-shown="false" className="hand" aria-hidden />
      </div>

      <div className="half-text">
        <div>
          <h2 id="own" className="title" style={edge("Make")}>
            Make one that nobody else has
          </h2>
          <p className="lead mt-5 max-w-[27rem] text-paper/80">
            The clay on this wheel is yours. Drag its wall to shape it, then
            finish it in the studio and order it.
          </p>
        </div>
        <ol className="grid gap-x-8 sm:grid-cols-3">
          {STEPS.map(({ name, text }, i) => (
            <li
              key={name}
              className="border-t border-paper/25 py-4 max-sm:grid max-sm:grid-cols-[6rem_1fr]"
            >
              <h3 className="name">
                {i + 1}. {name}
              </h3>
              <p className="text-paper/80 sm:mt-1.5">{text}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            href={pot ? wheelLink(pot) : "/wheel/"}
            className="button button-light"
          >
            {pot ? "Keep this shape" : "Go to the wheel"}
          </Link>
          {pot && (
            <p>
              {sizeText(pot)}. {holdsText(pot)}, {formatMoney(priceOf(pot))}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
