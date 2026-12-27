import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-leaf-dark text-white">
      <div className="page grid gap-10 py-16 md:grid-cols-[1fr_auto] md:items-end">
        <div className="max-w-xl">
          <p className="brand text-2xl">This is a demo store</p>
          <p className="mt-3 text-white/80">
            Mitti is a made-up brand, so nothing here is for sale and no payment
            is taken. Every picture and every 3D piece is made from numbers,
            without a camera. Built by Muhammad Hammad with Next.js, TypeScript
            and three.js.
          </p>
        </div>

        <ul className="flex flex-wrap gap-x-8 gap-y-3 font-medium">
          <li>
            <Link
              className="underline underline-offset-4 hover:no-underline"
              href="/wheel/"
            >
              Shape your own piece
            </Link>
          </li>
          <li>
            <a
              className="underline underline-offset-4 hover:no-underline"
              href="https://github.com/MMHFS-Hub/nextjs-woocommerce-store"
            >
              See the code
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
