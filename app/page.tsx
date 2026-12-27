import Link from "next/link";
import { GlazeBoard } from "@/components/home/glaze-board";
import { Hero } from "@/components/home/hero";
import { WheelTeaser } from "@/components/home/wheel-teaser";
import { Photo } from "@/components/photo";
import { Board } from "@/components/shop/board";
import { ShelfLinks } from "@/components/shop/shelf-links";
import { asset } from "@/lib/asset";
import { getProducts } from "@/lib/catalog";
import { edge } from "@/lib/edge";
import { CARE } from "@/lib/help";
import { shelvesOf } from "@/lib/shelves";

export default async function HomePage() {
  const products = await getProducts();

  return (
    <>
      <Hero>
        Thrown on the wheel, dipped by hand and fired at 1,240&nbsp;°C. Pick a
        glaze and pour it over the whole table.
      </Hero>

      <section aria-labelledby="collection">
        <div className="head">
          <h2 id="collection" className="title" style={edge("The")}>
            The collection
          </h2>
          <ShelfLinks shelves={shelvesOf(products)} />
        </div>
        <Board products={products} />
      </section>

      <section aria-labelledby="glazes">
        <div className="head">
          <h2 id="glazes" className="title" style={edge("Eight")}>
            Eight glazes
          </h2>
          <p className="lead max-w-[26rem] text-muted">
            Glaze is powder that melts into glass. It runs thin on every rim and
            gathers in every hollow, so no two pieces are the same.
          </p>
        </div>
        <GlazeBoard />
      </section>

      <WheelTeaser />

      <section className="halves" aria-labelledby="use">
        <div className="half-text bg-tint">
          <h2 id="use" className="title" style={edge("Made")}>
            Made to be used every day
          </h2>
          <dl>
            {CARE.map(({ name, text }) => (
              <div
                key={name}
                className="grid gap-x-8 border-t border-ink/15 py-3.5 sm:grid-cols-[11rem_1fr]"
              >
                <dt className="font-semibold">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <p>
            <Link href="/help/" className="button">
              Care, delivery and returns
            </Link>
          </p>
        </div>
        <div className="half-picture order-first sm:order-none">
          <Photo
            src={asset("/products/plate-use")}
            alt="A dinner plate, a bowl and a cup on a blue-green table in the sun"
            width={1000}
            height={1250}
          />
        </div>
      </section>
    </>
  );
}
