import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/product-card";
import { ProductView } from "@/components/product-view";
import { getProduct, getProducts } from "@/lib/catalog";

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

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const products = await getProducts();
  const others = products.filter((item) => item.slug !== slug).slice(0, 3);

  return (
    <div className="page pt-4 pb-28">
      <Link
        href="/#collection"
        className="text-muted underline-offset-4 hover:underline"
      >
        All pieces
      </Link>

      <ProductView product={product} />

      <section className="mt-24">
        <h2 className="text-3xl lg:text-4xl">Goes well with</h2>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 lg:gap-x-8">
          {others.map((item) => (
            <li key={item.slug} className="max-lg:last:hidden">
              <ProductCard product={item} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
