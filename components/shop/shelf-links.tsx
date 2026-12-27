import Link from "next/link";
import type { Shelf } from "@/lib/shelves";

/** The parts of the shop as links. The one that is open is filled. */
export function ShelfLinks({
  shelves,
  now,
}: {
  shelves: Shelf[];
  now?: string;
}) {
  return (
    <nav aria-label="Kinds of pieces" className="max-w-full min-w-0">
      <ul className="row-links">
        {shelves.map(({ slug, name, count }) => (
          <li key={slug}>
            <Link
              href={`/shop/${slug}/`}
              scroll={now === undefined}
              aria-current={slug === now ? "page" : undefined}
              className="chip"
            >
              {name}
              <span className="ml-2 opacity-60">{count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
