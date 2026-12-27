import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/photo";
import { Board } from "@/components/shop/board";
import { DipPage } from "@/components/shop/dip-page";
import { asset } from "@/lib/asset";
import { getProducts } from "@/lib/catalog";
import { edge } from "@/lib/edge";
import { GLAZES } from "@/lib/pot/glazes";
import type { Product } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => GLAZES.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const glaze = GLAZES.find((item) => item.id === id);

  return { title: glaze && `${glaze.name} glaze`, description: glaze?.text };
}

export default async function GlazePage({ params }: Props) {
  const { id } = await params;
  const glaze = GLAZES.find((item) => item.id === id);
  if (!glaze) notFound();

  const inGlaze = (product: Product) =>
    product.colours.find(({ pieces }) =>
      pieces?.some(({ pot }) => pot.glaze === id || pot.dip?.glaze === id),
    )?.id;
  const products = (await getProducts()).filter(inGlaze);

  return (
    <>
      <DipPage glaze={glaze.id} />
      <div className="halves halves-low bg-wall text-on">
        <div className="half-text">
          <h1 className="display" style={edge(glaze.name)}>
            {glaze.name}
          </h1>
          <div>
            <p className="lead max-w-[24rem]">{glaze.text}</p>
            <nav aria-label="Glazes" className="mt-6">
              <ul className="row-links">
                {GLAZES.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/glazes/${item.id}/`}
                      scroll={false}
                      aria-current={item.id === id ? "page" : undefined}
                      className="chip"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <div className="half-picture">
          <Photo
            first
            src={asset(`/glazes/${id}`)}
            alt={`${glaze.name} glaze from close up`}
            width={1000}
            height={1000}
          />
        </div>
      </div>
      <Board products={products} pick={inGlaze} heading="h2" />
    </>
  );
}
