import Image from "next/image";
import { Collection } from "@/components/collection";
import { asset } from "@/lib/asset";
import { getProducts } from "@/lib/catalog";

export default async function HomePage() {
  const products = await getProducts();

  return (
    <>
      {/* On very wide screens the picture stays at the right and fades out. */}
      <section className="relative bg-linear-to-b from-[#c3bdab] from-60% to-[#d2cbbe] to-80%">
        <Image
          src={asset("/scenes/shelf.webp")}
          alt="Stoneware bowls, a mug and vases in white, green and rust on a pale table"
          width={2000}
          height={950}
          priority
          className="h-[22rem] w-full object-cover object-right sm:h-[28rem] lg:h-[min(47.5vw,40rem)] 2xl:ml-auto 2xl:w-auto 2xl:mask-l-from-70%"
        />
        <div className="page inset-0 flex items-center bg-white pt-10 lg:absolute lg:bg-transparent lg:pt-0">
          <div className="max-w-xl lg:max-w-[36vw]">
            <h1 className="text-[clamp(2.5rem,5.4vw,4.75rem)]">
              Stoneware for everyday tables
            </h1>
            <p className="mt-5 max-w-sm text-lg lg:max-w-[min(26vw,24rem)]">
              Six pieces in earthy glazes, made to be used every day and washed
              in the dishwasher.
            </p>
            <a href="#collection" className="button mt-8">
              See the collection
            </a>
          </div>
        </div>
      </section>

      <Collection products={products} />

      <section
        id="care"
        className="page mt-24 grid scroll-mt-8 items-center gap-10 md:grid-cols-2 lg:gap-16"
      >
        <Image
          src={asset("/scenes/table.webp")}
          alt="Stacked bowls, a rust mug, a cup and two vases"
          width={1500}
          height={900}
          className="w-full"
        />
        <div>
          <h2 className="text-4xl lg:text-5xl">Made to be used</h2>
          <dl className="mt-8 divide-y divide-line border-y border-line">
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
      </section>
    </>
  );
}

function Care({ title, children }: { title: string; children: string }) {
  return (
    <div className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6">
      <dt className="font-semibold">{title}</dt>
      <dd className="text-muted">{children}</dd>
    </div>
  );
}
