"use client";

import Link from "next/link";
import { useEffect, useState, ViewTransition } from "react";
import { asset } from "@/lib/asset";
import { updateCart } from "@/lib/browser-store";
import { FREE_DELIVERY_FROM } from "@/lib/cart";
import { edge } from "@/lib/edge";
import { dip } from "@/lib/glaze-store";
import { CARE, DELIVERY_FACTS, RETURNS } from "@/lib/help";
import { formatMoney } from "@/lib/money";
import { show } from "@/lib/panels";
import { glazeOf } from "@/lib/pot/glazes";
import { holdsText, sizeText, weightText, wheelLink } from "@/lib/pot/own";
import type { Product } from "@/lib/types";
import { Photo } from "../photo";
import { PotView } from "../pot/pot-view";
import { SizeDrawing } from "../pot/size-drawing";
import { Quantity } from "../quantity";

export function ProductView({
  product,
  shelf,
}: {
  product: Product;
  shelf: { href: string; name: string };
}) {
  const [colour, setColour] = useState(product.colours[0]);
  const [quantity, setQuantity] = useState(1);

  // A link can name a colour. The page itself is the same file for all of them.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("colour");
    const wanted = product.colours.find((item) => item.id === id);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted) setColour(wanted);
  }, [product]);

  useEffect(() => {
    if (colour.glaze) dip(colour.glaze);
  }, [colour]);

  function choose(id: string) {
    const next = product.colours.find((item) => item.id === id);
    if (!next) return;
    setColour(next);
    window.history.replaceState(null, "", `?colour=${id}`);
  }

  function addToCart() {
    updateCart({
      type: "add",
      slug: product.slug,
      colourId: colour.id,
      quantity,
    });
    show("cart");
  }

  const name = `${product.name} in ${colour.name.toLowerCase()}`;
  const pot = colour.pieces?.length === 1 ? colour.pieces[0].pot : undefined;
  const [shown] = product.colours;

  return (
    <div className="product">
      <div className="product-photos">
        <ViewTransition name={`piece-${product.slug}`}>
          <PotView
            image={colour.image}
            alt={name}
            pieces={colour.pieces}
            view={colour.view}
          />
        </ViewTransition>
        {shown.use && (
          <figure data-glaze={shown.glaze}>
            <Photo
              src={shown.use}
              alt={`${product.name} in use`}
              width={1000}
              height={1250}
            />
            {shown !== colour && (
              <figcaption className="small">
                Shown in {shown.name.toLowerCase()}
              </figcaption>
            )}
          </figure>
        )}
        {colour.glaze && (
          <figure data-glaze={colour.glaze}>
            <Photo
              src={asset(`/glazes/${colour.glaze}`)}
              alt={`The glaze ${glazeOf(colour.glaze).name} from close up`}
              width={1000}
              height={1000}
            />
          </figure>
        )}
      </div>

      <div className="product-text">
        <div className="product-words">
          <nav aria-label="Where you are" className="small text-muted">
            <Link href="/shop/all/" className="hover:underline">
              Shop
            </Link>
            <span aria-hidden> / </span>
            <Link href={shelf.href} className="hover:underline">
              {shelf.name}
            </Link>
          </nav>

          <div className="mt-3 flex items-baseline justify-between gap-6">
            <h1 className="title" style={edge(product.name)}>
              {product.name}
            </h1>
            <p className="text-[1.375rem] font-[520] tracking-[-0.02em]">
              {formatMoney(product.price)}
            </p>
          </div>
          <p className="lead mt-3">{product.summary}</p>

          <fieldset className="mt-6">
            <legend>
              <span className="font-semibold">Glaze:</span> {colour.name}
            </legend>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {product.colours.map((item) => (
                <label
                  key={item.id}
                  data-glaze={item.glaze}
                  className="block cursor-pointer outline-offset-2 has-checked:outline-2 has-checked:outline-ink has-focus-visible:outline-2 has-focus-visible:outline-ink"
                >
                  <input
                    type="radio"
                    name="colour"
                    value={item.id}
                    checked={item.id === colour.id}
                    onChange={() => choose(item.id)}
                    className="sr-only"
                  />
                  <Photo
                    first
                    src={item.image}
                    alt={item.name}
                    width={200}
                    height={200}
                    className="aspect-square w-full bg-(--face) object-cover"
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex gap-3">
            <Quantity
              large
              name={product.name}
              value={quantity}
              onChange={setQuantity}
            />
            <button
              type="button"
              disabled={!product.inStock}
              onClick={addToCart}
              className="button flex-1"
            >
              {product.inStock
                ? `Add to cart, ${formatMoney(product.price * quantity)}`
                : "Sold out"}
            </button>
          </div>
          <p className="small mt-3 text-muted">
            {product.lowStock && (
              <span className="font-semibold text-alarm">
                Only {product.lowStock} left.{" "}
              </span>
            )}
            Free delivery from {formatMoney(FREE_DELIVERY_FROM)}, 30 days to
            send it back.
          </p>

          <div className="mt-6 border-b border-line">
            <Fold title="Size and details" open>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                {colour.pieces && <SizeDrawing pieces={colour.pieces} />}
                <ul className="grid min-w-48 flex-1 gap-1">
                  {pot && (
                    <>
                      <li>{sizeText(pot)}</li>
                      {pot.height > 40 && <li>{holdsText(pot)}</li>}
                      <li>Weighs about {weightText(pot)}</li>
                    </>
                  )}
                  {product.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </div>
            </Fold>
            <Fold title="Care">
              <Facts list={CARE} />
            </Fold>
            <Fold title="Delivery and returns">
              <Facts
                list={[...DELIVERY_FACTS.slice(0, 2), ...RETURNS.slice(0, 2)]}
              />
            </Fold>
          </div>

          {pot && (
            <p className="mt-5">
              Not quite the shape you want?{" "}
              <Link href={wheelLink(pot)} className="plain-link">
                Change it on the wheel
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Fold({
  title,
  open,
  children,
}: {
  title: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="fold" name="about" open={open}>
      <summary>
        {title}
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <path d="M0 7h14" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 0v14" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}

function Facts({ list }: { list: { name: string; text: string }[] }) {
  return (
    <dl className="grid gap-2">
      {list.map(({ name, text }) => (
        <div key={name}>
          <dt className="font-semibold">{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}
