"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { edge } from "@/lib/edge";
import { dip, FIRST_GLAZE, useGlaze } from "@/lib/glaze-store";
import { GLAZES, glazeOf, type GlazeId } from "@/lib/pot/glazes";
import type { Pour } from "@/kiln/pour";
import { Photo } from "../photo";

const WIDE = "(min-width: 56rem)";
const picture = (glaze: GlazeId, wide: boolean) =>
  asset(`/scenes/table-${glaze}${wide ? "" : "-small"}`);

const pictures = new Map<string, Promise<HTMLImageElement>>();

/** Loads a picture once, and keeps it. */
function load(src: string) {
  const known = pictures.get(src);
  if (known) return known;
  const open = async (file: string) => {
    const image = document.createElement("img");
    image.src = file;
    await image.decode();
    return image;
  };
  const ready = open(`${src}.avif`).catch(() => open(`${src}.webp`));
  pictures.set(src, ready);
  ready.catch(() => pictures.delete(src));
  return ready;
}

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];

export function Hero({ children }: { children: React.ReactNode }) {
  const glaze = useGlaze();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pour = useRef<Pour | null>(null);
  const [shown, setShown] = useState(glaze);
  const [pouring, setPouring] = useState(false);

  useEffect(() => {
    if (glaze === shown) return;
    let gone = false;
    const wide = window.matchMedia(WIDE).matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    void (async () => {
      const after = await load(picture(glaze, wide));
      if (gone) return;
      if (!still && canvas.current) {
        try {
          const before = await load(picture(shown, wide));
          const { Pour } = await import("@/kiln/pour");
          if (gone) return;
          pour.current ??= new Pour(canvas.current);
          setPouring(true);
          await pour.current.run(
            before,
            after,
            rgb(glazeOf(glaze).hex),
            wide ? { x: 1, y: 0.35 } : { x: 0.86, y: 1 },
          );
        } catch {
          // Without WebGL the new picture simply takes the place of the old one.
        }
      }
      if (gone) return;
      setShown(glaze);
      // The canvas goes when the new picture stands below it.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setPouring(false)),
      );
    })().catch(() => setShown(glaze));
    return () => {
      gone = true;
    };
  }, [glaze, shown]);

  useEffect(
    () => () => {
      pour.current?.dispose();
      pour.current = null;
    },
    [],
  );

  const now = glazeOf(glaze);

  return (
    <section className="hero">
      <div className="hero-picture">
        <picture>
          {[true, false].map((wide) =>
            ["avif", "webp"].map((type) => (
              <source
                key={`${wide}${type}`}
                media={wide ? WIDE : undefined}
                type={`image/${type}`}
                srcSet={`${picture(shown, wide)}.${type}`}
              />
            )),
          )}
          <img
            src={`${picture(shown, false)}.webp`}
            alt={`A table with a vase, a jar, bowls, plates and cups, all in the glaze ${glazeOf(shown).name}`}
            fetchPriority={shown === FIRST_GLAZE ? "high" : "auto"}
          />
        </picture>
        <canvas
          ref={canvas}
          className={pouring ? "visible" : "invisible"}
          aria-hidden
        />
      </div>

      <div className="hero-text">
        <div>
          <h1 className="display">
            {["Stoneware ", "for everyday ", "tables"].map((line) => (
              <span key={line} className="block" style={edge(line)}>
                {line}
              </span>
            ))}
          </h1>
          <p className="lead mt-6 max-w-[25rem]">{children}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href="/shop/all/" className="button button-light max-sm:px-5">
              Shop the collection
            </Link>
            <Link href="/wheel/" className="button button-line max-sm:px-5">
              Make your own
            </Link>
          </div>
        </div>

        <fieldset className="mt-10">
          <legend className="mb-4">
            <span className="font-semibold">{now.name}.</span> {now.text}
          </legend>
          <div className="tests">
            {GLAZES.map(({ id, name }) => (
              <label
                key={id}
                onPointerEnter={() => {
                  const wide = window.matchMedia(WIDE).matches;
                  void load(picture(id, wide)).catch(() => undefined);
                }}
              >
                <input
                  type="radio"
                  name="glaze"
                  value={id}
                  checked={id === glaze}
                  onChange={() => dip(id)}
                  className="sr-only"
                />
                <Photo
                  first
                  src={asset(`/glazes/test-${id}`)}
                  alt={name}
                  width={156}
                  height={216}
                />
                <span aria-hidden />
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  );
}
