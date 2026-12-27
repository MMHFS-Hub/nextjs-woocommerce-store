import Image from "next/image";
import Link from "next/link";
import { Collection } from "@/components/collection";
import { Hero } from "@/components/pot/hero";
import { asset } from "@/lib/asset";
import { getProducts } from "@/lib/catalog";

const STAGES = [
  {
    image: "clay",
    alt: "A pot of wet clay on a potter's wheel",
    title: "Shape",
    text: "Press the wall in or out, pull the rim up. The clay behaves like clay.",
  },
  {
    image: "glaze",
    alt: "The same pot, covered in two pale glazes",
    title: "Glaze",
    text: "Eight glazes, and a second dip as deep as you like.",
  },
  {
    image: "fire",
    alt: "The pot glowing orange in the dark kiln",
    title: "Fire",
    text: "At 1,240 °C the powder melts into glass and shows its colour.",
  },
  {
    image: "yours",
    alt: "The finished pot, blue-green and white, with a glossy surface",
    title: "Yours",
    text: "Turn it round, see its size and price, and put it in the cart.",
  },
] as const;

export default async function HomePage() {
  const products = await getProducts();

  return (
    <>
      <Hero>
        <h1 className="text-[clamp(2.75rem,6.6vw,6.5rem)] lg:max-w-[6.6em]">
          Stoneware for everyday tables
        </h1>
      </Hero>

      <Collection products={products} />

      <section className="page mt-28" aria-labelledby="own">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <h2 id="own" className="max-w-2xl text-4xl lg:text-6xl">
            Or make one that nobody else has
          </h2>
          <Link href="/wheel/" className="button">
            Go to the wheel
          </Link>
        </div>
        <ol className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
          {STAGES.map(({ image, alt, title, text }) => (
            <li key={image}>
              <Image
                src={asset(`/scenes/${image}.webp`)}
                alt={alt}
                width={880}
                height={1080}
                className="w-full bg-wall"
              />
              <h3 className="mt-4 text-xl">{title}</h3>
              <p className="mt-1.5 max-w-xs text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="care" className="mt-28 scroll-mt-8 bg-wall">
        <Image
          src={asset("/scenes/table.webp")}
          alt="A jar, two vases, a bowl and a mug on a pale table"
          width={1600}
          height={960}
          className="max-h-[42rem] w-full object-cover object-[50%_60%]"
        />
        <div className="bg-white">
          <div className="page grid gap-10 py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <h2 className="text-4xl lg:text-6xl">Made to be used</h2>
            <dl className="divide-y divide-line border-y border-line">
              <Care title="Dishwasher">
                Yes, every piece. The glaze does not fade.
              </Care>
              <Care title="Microwave and oven">
                Yes, up to 220 °C. Let the piece warm up with the oven.
              </Care>
              <Care title="Marks from cutlery">
                Rub them with baking soda and a wet cloth.
              </Care>
            </dl>
          </div>
        </div>
      </section>
    </>
  );
}

function Care({ title, children }: { title: string; children: string }) {
  return (
    <div className="grid gap-1 py-5 sm:grid-cols-[13rem_1fr] sm:gap-6">
      <dt className="font-semibold">{title}</dt>
      <dd className="text-muted">{children}</dd>
    </div>
  );
}
