import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Board } from "@/components/shop/board";
import { ProductView } from "@/components/shop/product-view";
import { getProduct, getProducts } from "@/lib/catalog";
import { edge } from "@/lib/edge";
import { slugOf } from "@/lib/shelves";
import type { Product } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  const products = await getProducts();

  return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  return { title: product?.name, description: product?.summary };
}

/** Pieces of another kind first, because they are used together. */
function together(product: Product, products: Product[]) {
  const others = products.filter(({ slug }) => slug !== product.slug);
  const start = products.indexOf(product);

  return others
    .toSorted((a, b) => {
      const kind =
        Number(a.category === product.category) -
        Number(b.category === product.category);
      const place = (item: Product) =>
        (products.indexOf(item) - start + products.length) % products.length;
      return kind || place(a) - place(b);
    })
    .slice(0, 4);
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  return (
    <>
      <ProductView
        product={product}
        shelf={{
          href: `/shop/${slugOf(product.category)}/`,
          name: product.category,
        }}
      />
      <section aria-labelledby="together">
        <div className="head">
          <h2 id="together" className="title" style={edge("Goes")}>
            Goes well with it
          </h2>
        </div>
        <div className="four">
          <Board
            products={together(product, await getProducts())}
            own={false}
          />
        </div>
      </section>
    </>
  );
}
