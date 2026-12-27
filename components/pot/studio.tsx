"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { updateCart } from "@/lib/browser-store";
import { edge } from "@/lib/edge";
import { dip as dipShop } from "@/lib/glaze-store";
import { formatMoney } from "@/lib/money";
import { show } from "@/lib/panels";
import { decodePot, encodePot } from "@/lib/pot/code";
import type { GlazeId } from "@/lib/pot/glazes";
import { glazeText, holdsText, OWN, sizeText, weightText } from "@/lib/pot/own";
import { LIMITS, priceOf, radiusAt, type Pot } from "@/lib/pot/pot";
import { SHAPES } from "@/lib/pot/shapes";
import { LUMPS, PLACES, press, pull } from "@/lib/pot/wheel";
import type { Clay, PotScene } from "@/kiln/scene";
import { Quantity } from "../quantity";
import { PotDrawing } from "./drawing";
import { Swatches } from "./swatches";
import { useHand } from "./use-hand";

type Step = "shape" | "glaze" | "yours";

const STEPS: { id: Step; name: string }[] = [
  { id: "shape", name: "Shape" },
  { id: "glaze", name: "Glaze" },
  { id: "yours", name: "Fire" },
];

const FIRST: Pot = {
  height: LUMPS[1].clay.height,
  radii: [...LUMPS[1].clay.radii],
  glaze: "sea",
  dip: { glaze: "chalk", depth: 0.4 },
  handle: false,
};

const STARTS: { name: string; clay: Clay; handle?: boolean }[] = [
  ...LUMPS.map(({ weight, clay }) => ({ name: weight, clay })),
  { name: "Vase", clay: SHAPES.vase },
  { name: "Mug", clay: SHAPES.mug, handle: true },
  { name: "Bowl", clay: SHAPES.bowl },
  { name: "Jar", clay: SHAPES.jar },
  { name: "Bottle", clay: SHAPES.bottle },
];

/** Handles only hold on walls that are neither too low nor too tall. */
const takesHandle = ({ height, radii }: Clay) =>
  height >= 62 && height <= 170 && radiusAt(radii, 0.5) < 80;

function start(): { pot: Pot; step: Step } {
  const query = new URLSearchParams(window.location.search);
  const pot = decodePot(query.get("pot") ?? "");
  return {
    pot: pot ?? FIRST,
    step: pot && query.get("step") === "yours" ? "yours" : "shape",
  };
}

export default function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PotScene | null>(null);
  const degrees = useRef<HTMLOutputElement>(null);
  const [ring, moveRing] = useHand();
  const [begin] = useState(start);
  const [pot, setPot] = useState(begin.pot);
  const [step, setStep] = useState<Step>(begin.step);
  const [past, setPast] = useState<Pot[]>([]);
  const [burning, setBurning] = useState(false);
  const [reached, setReached] = useState(0);
  const [failed, setFailed] = useState(false);
  const latest = useRef(pot);

  /** Changes the pot, and keeps the one before for "undo". */
  const change = useCallback((next: Pot, remember = true) => {
    const before = latest.current;
    latest.current = next;
    if (remember) setPast((list) => [...list.slice(-40), before]);
    setPot(next);
  }, []);

  useEffect(() => {
    let gone = false;
    let made: PotScene | null = null;
    void import("@/kiln/scene")
      .then(({ PotScene }) => {
        if (gone || !canvas.current) return;
        made = new PotScene(canvas.current, {
          wheel: true,
          plate: asset(`/scenes/plate-${latest.current.glaze}`),
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onHand: moveRing,
          onTouch: () => {
            const now = latest.current;
            setPast((list) =>
              list.at(-1) === now ? list : [...list.slice(-40), now],
            );
          },
          onClay: (clay) => {
            const next = { ...latest.current, ...clay };
            if (next.handle && !takesHandle(clay)) next.handle = false;
            latest.current = next;
            setPot(next);
          },
        });
        scene.current = made;
        made.setClay(
          {
            ...latest.current,
            handle: begin.step === "yours" && latest.current.handle,
          },
          { jump: true },
        );
        made.phase(begin.step === "yours" ? "fired" : "clay", { jump: true });
        const { ready } = made;
        void ready.then(() => !gone && made?.start());
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      scene.current = null;
      made?.dispose();
    };
  }, [begin, moveRing]);

  // The shop and the paper under the pot take on the glaze.
  useEffect(() => {
    dipShop(pot.glaze);
    void scene.current?.setPlate(asset(`/scenes/plate-${pot.glaze}`));
  }, [pot.glaze]);

  // The address always holds the piece, so a reload or a shared link brings it back.
  useEffect(() => {
    const later = setTimeout(() => {
      const query = new URLSearchParams({ pot: encodePot(pot) });
      if (step === "yours") query.set("step", "yours");
      window.history.replaceState(null, "", `?${query}`);
    }, 300);
    return () => clearTimeout(later);
  }, [pot, step]);

  const place = (next: Pot) => scene.current?.setClay(next);

  const go = (next: Step) => {
    if (burning || next === step) return;
    if (next === "yours") {
      setBurning(true);
      setReached(0);
      setStep("yours");
      let hottest = 0;
      const text = (value: number | null) => {
        const output = degrees.current;
        if (!output) return;
        output.dataset.shown = String(value !== null);
        if (value === null) return;
        hottest = Math.max(hottest, value);
        setReached(
          FIRING.filter(({ from }) =>
            from ? hottest > from - 1 : value < hottest - 40,
          ).length,
        );
        output.value = `${Math.round(value).toLocaleString("en-US")} °C`;
      };
      void (scene.current?.fire(text) ?? Promise.resolve()).then(() =>
        setBurning(false),
      );
      return;
    }
    setStep(next);
    place(next === "shape" ? { ...pot, handle: false } : pot);
    scene.current?.phase(next === "shape" ? "clay" : "raw");
  };

  const undo = () => {
    const before = past.at(-1);
    if (!before) return;
    setPast((list) => list.slice(0, -1));
    latest.current = before;
    setPot(before);
    place(step === "shape" ? { ...before, handle: false } : before);
  };

  const reshape = (clay: Clay) => {
    const next = { ...latest.current, height: clay.height, radii: clay.radii };
    change(next, false);
    place({ ...next, handle: false });
  };

  const startWith = ({ clay, handle = false }: (typeof STARTS)[number]) => {
    change({ ...latest.current, handle });
    void scene.current?.shape(
      { height: clay.height, radii: [...clay.radii] },
      1.5,
    );
    if (!scene.current)
      change(
        { ...latest.current, ...clay, radii: [...clay.radii], handle },
        false,
      );
  };

  const glaze = (some: Partial<Pot>) => {
    const next = { ...latest.current, ...some };
    change(next);
    place(next);
  };

  return (
    <div className="studio" data-glaze={pot.glaze}>
      <div className="studio-stage">
        <canvas
          ref={canvas}
          role="img"
          aria-label={
            step === "shape"
              ? "Your clay on the wheel. Drag its wall to shape it, or use the sliders."
              : `Your piece, ${glazeText(pot).toLowerCase()}`
          }
          className="size-full"
        />
        <div ref={ring} data-shown="false" className="hand" aria-hidden />
        <output
          ref={degrees}
          data-shown="false"
          className="degrees"
          aria-hidden
        />
        {failed && (
          <div className="absolute inset-0 grid place-items-center">
            <div className="w-72">
              <PotDrawing pot={pot} label="Your piece" />
              <p className="mt-2 text-center">
                Your browser can&apos;t show it in 3D. The sliders still work.
              </p>
            </div>
          </div>
        )}
        <p className="readout text-(--text)" hidden={burning}>
          {sizeText(pot)}. {holdsText(pot)}.
        </p>
      </div>

      <div className="studio-panel">
        <ol className="steps">
          {STEPS.map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                aria-current={id === step ? "step" : undefined}
                disabled={burning}
                onClick={() => go(id)}
              >
                {name}
              </button>
            </li>
          ))}
        </ol>

        {step === "shape" && (
          <>
            <h1 className="studio-title" style={edge("Shape")}>
              Shape your own piece
            </h1>
            <p className="mt-3">
              Drag the wall in or out. Pull the rim up to make it taller. No
              clay gets lost, so a pot that is squeezed has to grow.
            </p>
            <fieldset className="mt-5">
              <legend className="font-semibold">
                Start with a lump or a shape
              </legend>
              <div className="mt-3 grid grid-cols-4 items-start gap-2">
                {STARTS.map((one) => (
                  <button
                    key={one.name}
                    type="button"
                    onClick={() => startWith(one)}
                    className="cursor-pointer text-sm leading-tight hover:underline"
                  >
                    <PotDrawing
                      pot={{
                        ...one.clay,
                        radii: [...one.clay.radii],
                        glaze: "straw",
                        dip: null,
                        handle: one.handle ?? false,
                      }}
                      label=""
                      clay
                    />
                    <span className="mt-1 block">{one.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="mt-5 grid gap-2">
              <Measure
                label="Height"
                value={pot.height}
                low={LIMITS.height.low}
                high={LIMITS.height.high}
                onStart={() => change(pot)}
                onChange={(height) =>
                  reshape(pull(latest.current, height - latest.current.height))
                }
              />
              {PLACES.map(({ name, at }) => (
                <Measure
                  key={name}
                  label={name}
                  value={radiusAt(pot.radii, at) * 2}
                  low={LIMITS.radius.low * 2}
                  high={LIMITS.radius.high * 2}
                  onStart={() => change(pot)}
                  onChange={(wide) => {
                    let clay: Clay = latest.current;
                    for (let i = 0; i < 4; i++) {
                      clay = press(
                        clay,
                        at,
                        wide / 2 - radiusAt(clay.radii, at),
                        0.15,
                      );
                    }
                    reshape(clay);
                  }}
                />
              ))}
            </div>
            <div className="mt-4 mb-5 flex items-center justify-between gap-4">
              <label
                className={`flex items-center gap-3 ${takesHandle(pot) ? "cursor-pointer" : "text-muted"}`}
              >
                <input
                  type="checkbox"
                  className="size-5 accent-(--deep)"
                  checked={pot.handle}
                  disabled={!takesHandle(pot)}
                  onChange={(event) =>
                    change({ ...pot, handle: event.target.checked })
                  }
                />
                With a handle
              </label>
              <button
                type="button"
                disabled={!past.length}
                onClick={undo}
                className="cursor-pointer underline underline-offset-4 disabled:cursor-default disabled:text-muted disabled:no-underline"
              >
                Undo
              </button>
            </div>
            <div className="studio-next">
              <Price pot={pot} />
              <button
                type="button"
                className="button flex-1"
                onClick={() => go("glaze")}
              >
                Choose the glaze
              </button>
            </div>
          </>
        )}

        {step === "glaze" && (
          <>
            <h1 className="studio-title" style={edge("Dip")}>
              Dip it in a glaze
            </h1>
            <p className="mt-3">
              Before the fire, glaze is a pale powder. The kiln brings out the
              colour you see in the samples.
            </p>
            <div className="mt-6 mb-6 grid gap-7">
              <Swatches
                legend="First glaze"
                value={pot.glaze}
                onChange={(id) => id && glaze({ glaze: id })}
              />
              <Swatches
                legend="Second dip"
                none="None"
                value={pot.dip?.glaze ?? null}
                onChange={(id: GlazeId | null) =>
                  glaze({
                    dip: id && { glaze: id, depth: pot.dip?.depth ?? 0.4 },
                  })
                }
              />
              {pot.dip && (
                <Measure
                  label="How deep"
                  value={pot.dip.depth * 100}
                  low={8}
                  high={92}
                  unit="%"
                  onStart={() => change(pot)}
                  onChange={(depth) => {
                    const next = {
                      ...pot,
                      dip: { glaze: pot.dip!.glaze, depth: depth / 100 },
                    };
                    change(next, false);
                    place(next);
                  }}
                />
              )}
            </div>
            <div className="studio-next">
              <Price pot={pot} />
              <button
                type="button"
                className="button flex-1"
                onClick={() => go("yours")}
              >
                Fire it at 1,240&nbsp;°C
              </button>
            </div>
          </>
        )}

        {step === "yours" &&
          (burning ? <Kiln reached={reached} /> : <Yours pot={pot} />)}
      </div>
    </div>
  );
}

/** Changes with every touch, so there is no surprise at the end. */
function Price({ pot }: { pot: Pot }) {
  return (
    <p className="min-w-16 text-2xl">
      <span className="sr-only">Price: </span>
      {formatMoney(priceOf(pot))}
    </p>
  );
}

function Measure({
  label,
  value,
  low,
  high,
  unit,
  onStart,
  onChange,
}: {
  label: string;
  value: number;
  low: number;
  high: number;
  unit?: "%";
  onStart: () => void;
  onChange: (value: number) => void;
}) {
  const text = unit
    ? `${Math.round(value)} %`
    : `${(value / 10).toFixed(1)} cm`;
  return (
    <label className="grid grid-cols-[5.5rem_1fr_4.2rem] items-center gap-3">
      {label}
      <input
        type="range"
        min={low}
        max={high}
        step={1}
        value={value}
        aria-valuetext={text}
        onPointerDown={onStart}
        onKeyDown={(event) => {
          if (!event.repeat && event.key.startsWith("Arrow")) onStart();
        }}
        onChange={(event) => onChange(Number(event.target.value))}
        className="slider"
      />
      <output className="text-right">{text}</output>
    </label>
  );
}

/** What happens to a pot in the fire, and from how many degrees on. */
const FIRING = [
  { from: 100, text: "The last water leaves the clay" },
  { from: 600, text: "It can never be soft again" },
  { from: 1000, text: "It glows, and its grains grow together" },
  { from: 1240, text: "The powder melts into glass" },
  { from: 0, text: "The door stays shut for a whole day" },
];

function Kiln({ reached }: { reached: number }) {
  return (
    <>
      <h1 className="studio-title" style={edge("In")} role="status">
        In the kiln
      </h1>
      <p className="mt-3">
        A real kiln needs two days for this. Here it takes four seconds.
      </p>
      <ol className="mt-6 divide-y divide-line border-y border-line">
        {FIRING.map(({ from, text }, i) => (
          <li
            key={text}
            className={`grid grid-cols-[5.5rem_1fr] py-4 transition-opacity duration-300 ${i < reached ? "" : "opacity-35"}`}
          >
            <span className="font-semibold">
              {from ? `${from.toLocaleString("en-US")}\u00a0°C` : "Cooling"}
            </span>
            {text}
          </li>
        ))}
      </ol>
    </>
  );
}

function Yours({ pot }: { pot: Pot }) {
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);
  const code = encodePot(pot);

  const add = () => {
    updateCart({ type: "add", slug: OWN, colourId: code, quantity });
    show("cart");
  };

  const download = async () => {
    const [{ potToStl }, { handleSolid }] = await Promise.all([
      import("@/lib/pot/stl"),
      import("@/kiln/handle"),
    ]);
    const file = potToStl(pot, pot.handle ? handleSolid(pot) : []);
    const url = URL.createObjectURL(new Blob([file], { type: "model/stl" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-pot.stl";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <h1 className="studio-title" style={edge("Nobody")}>
        Nobody else has this one
      </h1>
      <p className="mt-3 text-[1.375rem] font-[520] tracking-[-0.02em]">
        {formatMoney(priceOf(pot))}
      </p>
      <ul className="mt-5 divide-y divide-line border-y border-line">
        {[
          glazeText(pot),
          sizeText(pot),
          holdsText(pot),
          `Weighs about ${weightText(pot)}`,
        ].map((text) => (
          <li key={text} className="py-2.5">
            {text}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex gap-3">
        <Quantity
          large
          name="your own piece"
          value={quantity}
          onChange={setQuantity}
        />
        <button type="button" className="button flex-1" onClick={add}>
          Add to cart
        </button>
      </div>
      <div className="mt-6 grid justify-items-start gap-2 pb-6">
        <button
          type="button"
          className="cursor-pointer underline underline-offset-4 hover:no-underline"
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Link copied" : "Copy a link to this piece"}
        </button>
        <button
          type="button"
          className="cursor-pointer underline underline-offset-4 hover:no-underline"
          onClick={() => void download()}
        >
          Download the shape for a 3D printer
        </button>
      </div>
    </>
  );
}
