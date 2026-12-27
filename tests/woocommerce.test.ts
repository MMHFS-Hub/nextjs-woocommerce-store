import { describe, expect, it, vi } from "vitest";
import {
  fetchWooCommerceProducts,
  toProduct,
  type WooProduct,
} from "@/lib/catalog/woocommerce";

const item: WooProduct = {
  name: "Salt &amp; pepper bowl",
  slug: "salt-bowl",
  short_description: "<p>Two small bowls&nbsp;in one.</p>",
  description: "<ul><li>8 cm wide</li><li>Oven safe</li></ul>",
  prices: { price: "2850", currency_minor_unit: 2 },
  images: [
    { src: "https://shop.test/1.jpg", alt: "Bowl in rust" },
    { src: "https://shop.test/2.jpg", alt: "Bowl in ink" },
  ],
  categories: [
    { name: "Uncategorized", slug: "uncategorized" },
    { name: "Bowls &amp; plates", slug: "bowls" },
  ],
  attributes: [
    {
      name: "Color",
      terms: [
        { name: "Ink", slug: "ink" },
        { name: "Rust", slug: "rust" },
      ],
    },
  ],
  is_in_stock: true,
  low_stock_remaining: 2,
};

describe("toProduct", () => {
  it("turns a WooCommerce product into a shop product", () => {
    expect(toProduct(item)).toMatchObject({
      slug: "salt-bowl",
      name: "Salt & pepper bowl",
      category: "Bowls & plates",
      price: 28_50,
      summary: "Two small bowls in one.",
      details: ["8 cm wide", "Oven safe"],
      inStock: true,
      lowStock: 2,
    });
  });

  it("matches each colour with the picture that shows it", () => {
    const { colours } = toProduct(item);

    expect(colours.map(({ id, image }) => [id, image])).toEqual([
      ["ink", "https://shop.test/2.jpg"],
      ["rust", "https://shop.test/1.jpg"],
    ]);
  });

  it("understands currencies without cents", () => {
    const prices = { price: "1200", currency_minor_unit: 0 };

    expect(toProduct({ ...item, prices }).price).toBe(1200_00);
  });

  it("still works for a product without colours or category", () => {
    const { colours, category } = toProduct({
      ...item,
      attributes: [],
      categories: [],
    });

    expect(category).toBe("Other");
    expect(colours).toHaveLength(1);
    expect(colours[0].image).toBe("https://shop.test/1.jpg");
  });
});

describe("fetchWooCommerceProducts", () => {
  const answer = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status });

  it("reads page after page until the last one", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(answer(Array.from({ length: 100 }, () => item)))
      .mockResolvedValueOnce(answer([item]));

    const products = await fetchWooCommerceProducts(
      "https://shop.test",
      fetcher,
    );

    expect(products).toHaveLength(101);
    expect(String(fetcher.mock.calls[1][0])).toBe(
      "https://shop.test/wp-json/wc/store/v1/products?per_page=100&page=2",
    );
  });

  it("stops the build with a clear message when the store does not answer", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(answer({}, 404));

    await expect(
      fetchWooCommerceProducts("https://shop.test", fetcher),
    ).rejects.toThrow(/answered 404.*WOOCOMMERCE_URL/);
  });
});
