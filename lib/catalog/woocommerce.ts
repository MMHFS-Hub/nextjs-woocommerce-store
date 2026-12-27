import type { Colour, Product } from "../types";

/**
 * The parts of a WooCommerce product that this shop uses.
 * They come from the public Store API, so no secret key is needed.
 */
export type WooProduct = {
  name: string;
  slug: string;
  short_description: string;
  description: string;
  prices: { price: string; currency_minor_unit: number };
  images: { src: string; alt: string }[];
  categories: { name: string; slug: string }[];
  attributes: { name: string; terms: { name: string; slug: string }[] }[];
  is_in_stock: boolean;
  low_stock_remaining: number | null;
};

const PAGE_SIZE = 100;

export async function fetchWooCommerceProducts(
  storeUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<Product[]> {
  const products: Product[] = [];

  for (let page = 1; ; page += 1) {
    const url = new URL("/wp-json/wc/store/v1/products", storeUrl);
    url.searchParams.set("per_page", String(PAGE_SIZE));
    url.searchParams.set("page", String(page));

    const response = await fetcher(url);

    if (!response.ok) {
      throw new Error(
        `WooCommerce answered ${response.status} for ${url.pathname}. ` +
          "Check WOOCOMMERCE_URL and that the store is public.",
      );
    }

    const items = (await response.json()) as WooProduct[];
    products.push(...items.map(toProduct));

    if (items.length < PAGE_SIZE) return products;
  }
}

export function toProduct(item: WooProduct): Product {
  return {
    slug: item.slug,
    name: decodeEntities(item.name),
    category: toCategory(item.categories),
    price: toCents(item.prices),
    summary: toText(item.short_description),
    details: toLines(item.description),
    colours: toColours(item),
    inStock: item.is_in_stock,
    lowStock: item.low_stock_remaining ?? undefined,
  };
}

/** WooCommerce sends "6400" with 2 minor units, or "64" with 0. */
function toCents({ price, currency_minor_unit }: WooProduct["prices"]): number {
  return Math.round(Number(price) * 10 ** (2 - currency_minor_unit));
}

/** A product without a category is in "Uncategorized" in WooCommerce. */
function toCategory(categories: WooProduct["categories"]): string {
  const category = categories.find(({ slug }) => slug !== "uncategorized");

  return category ? decodeEntities(category.name) : "Other";
}

function toColours(item: WooProduct): Colour[] {
  const [firstImage] = item.images;
  const terms =
    item.attributes.find(({ name }) => /^colou?r$/i.test(name))?.terms ?? [];

  if (terms.length === 0) {
    return [
      {
        id: "standard",
        name: "Standard",
        hex: "#b8b2a7",
        image: firstImage?.src ?? "",
      },
    ];
  }

  return terms.map((term, index) => {
    // A picture belongs to a colour when its alt text names that colour.
    const image =
      item.images.find(({ alt }) =>
        alt.toLowerCase().includes(term.name.toLowerCase()),
      ) ??
      item.images[index] ??
      firstImage;

    return {
      id: term.slug,
      name: term.name,
      hex: COLOUR_HEX[term.slug] ?? "#b8b2a7",
      image: image?.src ?? "",
    };
  });
}

const COLOUR_HEX: Record<string, string> = {
  chalk: "#e4ddd0",
  olive: "#4f5c31",
  ink: "#26323c",
  rust: "#b4532c",
  sage: "#8b9a80",
};

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&nbsp;": " ",
};

function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&[a-z]+;/g, (entity) => ENTITIES[entity] ?? entity);
}

function toText(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function toLines(html: string): string[] {
  return html
    .split(/<\/(?:p|li|div)>|<br\s*\/?>/)
    .map(toText)
    .filter(Boolean);
}
