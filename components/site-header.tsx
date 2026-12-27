import Link from "next/link";
import { CartLink } from "./cart-link";

export function SiteHeader() {
  return (
    <header className="page relative z-10 flex h-20 items-center justify-between gap-5">
      <Link
        href="/"
        className="brand flex items-baseline gap-2.5 text-[1.75rem]"
      >
        Mitti
        <span lang="ur" dir="rtl" className="mitti-urdu" aria-hidden>
          مٹی
        </span>
      </Link>

      <nav
        aria-label="Main"
        className="flex items-center gap-4 font-medium sm:gap-9"
      >
        <Link
          href="/#collection"
          className="underline-offset-4 hover:underline max-sm:hidden"
        >
          Shop
        </Link>
        <Link href="/wheel/" className="underline-offset-4 hover:underline">
          Your own piece
        </Link>
        <Link
          href="/#care"
          className="underline-offset-4 hover:underline max-sm:hidden"
        >
          Care
        </Link>
        <CartLink />
      </nav>
    </header>
  );
}
