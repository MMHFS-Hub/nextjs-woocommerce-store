import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Board } from "@/components/shop/board";
import { ShelfLinks } from "@/components/shop/shelf-links";
import { getProducts } from "@/lib/catalog";
import { edge } from "@/lib/edge";
import { shelvesOf, slugOf } from "@/lib/shelves";

type Props = { params: Promise<{ shelf: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return shelvesOf(await getProducts()).map(({ slug }) => ({ shelf: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { shelf } = await params;
  const open = shelvesOf(await getProducts()).find(
    ({ slug }) => slug === shelf,
  );

  return { title: open?.name };
}

export default async function ShelfPage({ params }: Props) {
  const { shelf } = await params;
  const products = await getProducts();
  const shelves = shelvesOf(products);
  const open = shelves.find(({ slug }) => slug === shelf);
  if (!open) notFound();

  return (
    <>
      <div className="head">
        <h1 className="title" style={edge(open.name)}>
          {open.name}
        </h1>
        <ShelfLinks shelves={shelves} now={shelf} />
      </div>
      <Board
        heading="h2"
        products={products.filter(
          ({ category }) => shelf === "all" || slugOf(category) === shelf,
        )}
      />
    </>
  );
}
