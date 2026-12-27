import { cache } from "react";
import type { Product } from "../types";
import { sampleProducts } from "./sample";
import { fetchWooCommerceProducts } from "./woocommerce";

/**
 * The one place that decides where products come from.
 * With WOOCOMMERCE_URL set, the pages are built from a real WooCommerce store.
 * Without it, they use the sample collection.
 */
export const getProducts = cache(async (): Promise<Product[]> => {
  const url = process.env.WOOCOMMERCE_URL;

  return url ? fetchWooCommerceProducts(url) : sampleProducts;
});

export async function getProduct(slug: string): Promise<Product | undefined> {
  const products = await getProducts();

  return products.find((product) => product.slug === slug);
}
