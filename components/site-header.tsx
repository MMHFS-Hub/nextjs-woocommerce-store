import Link from "next/link";
import { CartLink } from "./cart-link";

export function SiteHeader() {
  return (
    <header className="page flex h-20 items-center justify-between gap-6">
      <Link href="/" className="brand text-3xl">
        Mitti
      </Link>

      <nav aria-label="Main" className="flex items-center gap-6 sm:gap-9">
        <Link href="/#collection" className="hover:underline">
          Shop
        </Link>
        <Link href="/#care" className="hover:underline">
          Care
        </Link>
        <CartLink />
      </nav>
    </header>
  );
}
