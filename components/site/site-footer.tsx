import Link from "next/link";
import type { Shelf } from "@/lib/shelves";

export function SiteFooter({ shelves }: { shelves: Shelf[] }) {
  return (
    <footer className="bg-deep text-paper">
      <div className="page grid grid-cols-2 gap-x-6 gap-y-8 py-(--block) lg:grid-cols-[1.9fr_1fr_1fr_1fr] lg:gap-x-10">
        <div className="max-lg:col-span-2">
          <p className="flex items-center gap-2 text-[1.625rem] leading-none font-[560] tracking-[-0.03em]">
            Mitti
            <span lang="ur" dir="rtl" className="urdu">
              مٹی
            </span>
          </p>
          <p className="mt-4 max-w-[26rem] text-paper/80">
            Mitti is Urdu for clay. It is also a made-up brand: this is a demo
            store, nothing here is for sale and no payment is taken.
          </p>
        </div>
        <Links
          title="Shop"
          links={[
            ...shelves.map(({ slug, name }) => ({
              href: `/shop/${slug}/`,
              name,
            })),
          ]}
        />
        <Links
          title="Make"
          links={[
            { href: "/wheel/", name: "Your own piece" },
            { href: "/glazes/", name: "Eight glazes" },
          ]}
        />
        <Links
          title="Help"
          links={[
            { href: "/help/#care", name: "Care" },
            { href: "/help/#delivery", name: "Delivery" },
            { href: "/help/#returns", name: "Returns" },
            { href: "/help/#questions", name: "Questions" },
          ]}
        />
      </div>
      <div className="page small flex flex-wrap justify-between gap-x-10 gap-y-2 border-t border-paper/20 py-5 text-paper/80">
        <p>
          Designed and built by Muhammad Hammad. Every photo and every 3D piece
          is rendered, without a camera.
        </p>
        <a
          className="plain-link text-paper"
          href="https://github.com/MMHFS-Hub/nextjs-woocommerce-store"
        >
          See the code
        </a>
      </div>
    </footer>
  );
}

function Links({
  title,
  links,
}: {
  title: string;
  links: { href: string; name: string }[];
}) {
  return (
    <nav aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3 grid gap-2 text-paper/80">
        {links.map(({ href, name }) => (
          <li key={href}>
            <Link
              href={href}
              className="underline-offset-4 hover:text-paper hover:underline"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
