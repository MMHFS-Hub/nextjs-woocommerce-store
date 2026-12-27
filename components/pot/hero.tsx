"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { holdsText, sizeText, wheelLink } from "@/lib/pot/own";
import type { Pot } from "@/lib/pot/pot";
import { SHAPES } from "@/lib/pot/shapes";
import { LUMPS } from "@/lib/pot/wheel";
import type { PotScene } from "@/kiln/scene";
import { useHand } from "./use-hand";

const LUMP: Pot = {
  height: LUMPS[1].clay.height,
  radii: [...LUMPS[1].clay.radii],
  glaze: "sea",
  dip: { glaze: "chalk", depth: 0.42 },
  handle: false,
};
const GOAL: Pot = { ...LUMP, ...SHAPES.vase, height: 214, handle: false };

/** The first thing a visitor sees: clay on a turning wheel, and it is theirs. */
export function Hero({ children }: { children: React.ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ring, moveRing] = useHand();
  const [pot, setPot] = useState<Pot | null>(null);
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    let made: PotScene | null = null;
    let measure = () => undefined as void;
    void import("@/kiln/scene")
      .then(async ({ PotScene }) => {
        if (gone || !canvas.current) return;
        const still = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        let own = false;
        made = new PotScene(canvas.current, {
          wheel: true,
          still,
          distance: 1095,
          onHand: moveRing,
          onTouch: () => {
            own = true;
            setTouched(true);
          },
          onClay: (clay) => own && setPot({ ...LUMP, ...clay }),
        });
        const scene = made;
        measure = () => {
          const wide = window.innerWidth >= 1024;
          scene.keepFree(wide ? 0.44 : 0, wide ? 0.04 : 0, true);
        };
        measure();
        window.addEventListener("resize", measure);
        scene.phase("clay", { jump: true });
        scene.setClay(still ? GOAL : LUMP, { jump: true });
        scene.start();
        setReady(true);
        if (still) return;
        await new Promise((done) => setTimeout(done, 900));
        if (!gone && !own) await scene.shape(GOAL, 4.6, false);
        if (!gone && !own) scene.beckon();
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      window.removeEventListener("resize", measure);
      made?.dispose();
    };
  }, [moveRing]);

  return (
    <section
      ref={section}
      className="relative isolate flex flex-col bg-wall lg:-mt-20 lg:min-h-[min(100svh,60rem)] lg:justify-end"
    >
      <div className="relative h-[56svh] w-full lg:absolute lg:inset-0 lg:h-full">
        {failed && (
          <Image
            src={asset("/scenes/clay.webp")}
            alt="Wet clay on a potter's wheel"
            width={880}
            height={1080}
            className="absolute inset-0 size-full object-cover object-[50%_64%] lg:left-[45%] lg:w-[55%] lg:mask-l-from-70%"
          />
        )}
        <canvas
          ref={canvas}
          hidden={failed}
          role="img"
          aria-label="Clay on a turning potter's wheel. Drag its wall to shape it."
          className={`size-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <div ref={ring} data-shown="false" className="hand" aria-hidden />
      </div>

      <div className="page pointer-events-none relative pt-6 pb-12 lg:pb-16">
        <div className="max-w-[44rem]">{children}</div>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          {pot ? (
            <Link href={wheelLink(pot)} className="button pointer-events-auto">
              Keep this shape
            </Link>
          ) : (
            <a href="#collection" className="button pointer-events-auto">
              See the collection
            </a>
          )}
          <p className="max-w-xs">
            {pot
              ? `${sizeText(pot)}. ${holdsText(pot)}.`
              : !touched &&
                !failed &&
                "The clay on this wheel is yours. Drag its wall to shape it."}
          </p>
        </div>
      </div>
    </section>
  );
}
