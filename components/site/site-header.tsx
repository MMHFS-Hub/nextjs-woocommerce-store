"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/browser-store";
import { show } from "@/lib/panels";
import { GLAZES } from "@/lib/pot/glazes";
import type { Shelf } from "@/lib/shelves";
import { Photo } from "../photo";
import { CartIcon, CloseIcon, MenuIcon, SearchIcon } from "./icons";

const LINKS = [
  { href: "/glazes/", name: "Glazes" },
  { href: "/wheel/", name: "Your own piece" },
  { href: "/help/", name: "Help" },
];

export function SiteHeader({ shelves }: { shelves: Shelf[] }) {
  const path = usePathname();
  const header = useRef<HTMLElement>(null);
  const [menu, setMenu] = useState(false);
  const [scroll, setScroll] = useState({ top: true, away: false });
  const [seen, setSeen] = useState(path);

  // Another page: the menu has done its work.
  if (seen !== path) {
    setSeen(path);
    setMenu(false);
  }

  useEffect(() => {
    let last = window.scrollY;
    const follow = () => {
      const now = window.scrollY;
      const down = now > last + 4 && now > 120;
      const up = now < last - 4 || now <= 120;
      last = now;
      setScroll((old) => {
        const next = {
          top: now < 8,
          away: down ? true : up ? false : old.away,
        };
        return next.top === old.top && next.away === old.away ? old : next;
      });
    };
    window.addEventListener("scroll", follow, { passive: true });
    return () => window.removeEventListener("scroll", follow);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (
        event.type === "pointerdown" &&
        header.current?.contains(event.target as Node)
      )
        return;
      setMenu(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [menu]);

  return (
    <header
      ref={header}
      className="header"
      data-clear={path === "/" && scroll.top && !menu}
      data-away={scroll.away && !menu}
    >
      <div className="header-row">
        <nav aria-label="Main" className="flex items-center gap-7">
          <button
            type="button"
            aria-expanded={menu}
            aria-controls="menu"
            onClick={() => setMenu(!menu)}
            className="-ml-2.5 flex min-h-11 items-center gap-2 px-2.5 font-medium lg:ml-0 lg:px-0"
          >
            <span className="lg:hidden">
              {menu ? <CloseIcon /> : <MenuIcon />}
            </span>
            <span className="max-lg:sr-only">Shop</span>
          </button>
          {LINKS.map(({ href, name }) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className="font-medium underline-offset-[0.4em] hover:underline aria-[current=page]:underline max-lg:hidden"
            >
              {name}
            </Link>
          ))}
        </nav>

        <Link
          href="/"
          className="flex items-center gap-2 text-[1.625rem] leading-none font-[560] tracking-[-0.03em]"
        >
          Mitti
          <span lang="ur" dir="rtl" className="urdu" aria-hidden>
            مٹی
          </span>
        </Link>

        <div className="-mr-2.5 flex items-center justify-end gap-1">
          <button
            type="button"
            aria-label="Search"
            onClick={() => show("search")}
            className="icon-button"
          >
            <SearchIcon />
          </button>
          <CartButton />
        </div>
      </div>

      <nav id="menu" aria-label="Shop" className="menu" data-open={menu}>
        <ul className="grid grid-cols-2 lg:grid-cols-4">
          {shelves.map(({ slug, name, count, image, glaze }) => (
            <li key={slug} data-glaze={glaze}>
              <Link href={`/shop/${slug}/`} className="group block">
                <span className="block h-36 overflow-hidden bg-(--face) lg:h-60">
                  <Photo
                    src={image}
                    alt=""
                    width={800}
                    height={1000}
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </span>
                <span className="flex items-baseline justify-between px-(--gutter) py-3.5 text-(--menu)">
                  <span className="name underline-offset-4 group-hover:underline">
                    {name}
                  </span>
                  <span className="opacity-70 max-sm:hidden">{count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t border-current/20 px-(--gutter) py-4">
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {GLAZES.map(({ id, name, hex }) => (
              <li key={id}>
                <Link
                  href={`/glazes/${id}/`}
                  className="flex min-h-9 items-center gap-2 underline-offset-4 hover:underline"
                >
                  <span
                    aria-hidden
                    className="size-3.5 rounded-full border border-current/50"
                    style={{ background: hex }}
                  />
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-x-7 lg:hidden">
            {LINKS.map(({ href, name }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex min-h-11 items-center font-medium underline-offset-4 hover:underline"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}

function CartButton() {
  const { lines } = useCart();
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <button
      type="button"
      onClick={() => show("cart")}
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="icon-button relative"
    >
      <CartIcon />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-paper px-1 text-[0.6875rem] leading-none font-bold text-ink"
        >
          {count}
        </span>
      )}
    </button>
  );
}
