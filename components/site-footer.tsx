export function SiteFooter() {
  return (
    <footer className="mt-24 bg-leaf-dark text-white">
      <div className="page grid gap-8 py-14 md:grid-cols-[1fr_auto] md:items-end">
        <div className="max-w-xl">
          <p className="brand text-2xl">This is a demo store</p>
          <p className="mt-3 text-white/80">
            Mitti is a made-up brand, so nothing here is for sale and no payment
            is taken. Built by Muhammad Hammad with Next.js and TypeScript.
          </p>
        </div>

        <ul className="flex flex-wrap gap-x-8 gap-y-3 font-medium">
          <li>
            <a
              className="underline underline-offset-4 hover:no-underline"
              href="https://github.com/MMHFS-Hub/nextjs-woocommerce-store"
            >
              See the code
            </a>
          </li>
          <li>
            <a
              className="underline underline-offset-4 hover:no-underline"
              href="https://www.fiverr.com/hammadwebexpert"
            >
              Get a store like this
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
