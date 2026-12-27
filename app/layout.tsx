import "@fontsource-variable/host-grotesk/wght.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { CartDrawer } from "@/components/shop/cart-drawer";
import { SearchSheet } from "@/components/shop/search-sheet";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { FREE_DELIVERY_FROM } from "@/lib/cart";
import { getProducts } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { shelvesOf } from "@/lib/shelves";

const urdu = localFont({
  src: "./fonts/mitti.woff2",
  variable: "--urdu",
  display: "block",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://mmhfs-hub.github.io"),
  title: {
    default: "Mitti | Stoneware for everyday tables",
    template: "%s | Mitti",
  },
  description:
    "Stoneware in eight glazes. Pour a glaze over the whole shop, turn every piece in 3D, or shape your own on a potter's wheel. A demo store built with Next.js.",
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#39636e" };

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const products = await getProducts();
  const shelves = shelvesOf(products);

  return (
    <html
      lang="en"
      className={urdu.variable}
      data-glaze="sea"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="button sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-40"
        >
          Skip to the content
        </a>
        <p className="page small flex h-9 items-center justify-between gap-6 bg-deep text-paper">
          <span>Free delivery from {formatMoney(FREE_DELIVERY_FROM)}</span>
          <span>
            Demo store
            <span className="max-sm:hidden">, nothing is really sold</span>
          </span>
        </p>
        <SiteHeader shelves={shelves} />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter shelves={shelves} />
        <CartDrawer products={products} />
        <SearchSheet products={products} />
      </body>
    </html>
  );
}
