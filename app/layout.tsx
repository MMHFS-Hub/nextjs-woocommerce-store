import "@fontsource-variable/mona-sans/wdth.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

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
    "Stoneware in 3D. Turn every piece, or shape your own on a potter's wheel, glaze it and order it. A demo store built with Next.js.",
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#dbd5cc" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={urdu.variable}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#content"
          className="button sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10"
        >
          Skip to the content
        </a>
        <SiteHeader />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
