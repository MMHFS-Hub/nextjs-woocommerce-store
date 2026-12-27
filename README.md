# Mitti: an online store with a potter's wheel

Every piece in this store is live 3D. And if nothing fits, customers make their own: they shape clay on a turning wheel, dip it in two glazes, fire it and order it.

**[Open the live store](https://mmhfs-hub.github.io/nextjs-woocommerce-store/)**

![Clay is shaped into a vase on a potter's wheel, glazed, fired in a glowing kiln and put into the cart](docs/wheel.webp)

> Demo project. Mitti is a made-up brand, nothing is for sale and no payment is taken.

## What customers can do

- **Shape clay** with a mouse, a finger or a keyboard. No clay gets lost: a pot that is squeezed grows, one that opens sinks down
- **Glaze and fire it.** Eight glazes, a second dip as deep as they like, and a kiln that melts the powder at 1,240 °C
- **Know everything at once:** size, volume, weight and price change with every touch
- **Order it**, send it to a friend as a link, or download it for a 3D printer
- **Turn every piece of the collection**, watch a new glaze run over it, and see how large it is
- **Shop as usual:** filters, search, cart and checkout, on a phone too

|                                                                    |                                                                                           |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| ![A finished vase in the studio, with its price](docs/studio.webp) | ![The work sheet of an order, with a cut through the vase](docs/worksheet.webp)           |
| ![A product page with a vase in 3D](docs/product.webp)             | ![The collection with mugs, vases, bowls and plates in many glazes](docs/collection.webp) |

## What the maker gets

An order for an own piece carries the whole design. The store turns it into a work sheet: a cut through the wall, the size at rim, neck, belly and foot, the larger size on the wheel because clay shrinks, how much clay to weigh, and how deep to dip.

## How it works

A pot is 17 numbers: how wide it is at 17 heights. Everything comes from them.

- **One shape for all of it.** Clay, photos, price, volume, the drawing in the cart, the work sheet and the 3D file are worked out from the same numbers. Nothing can disagree. See [`lib/pot/`](lib/pot).
- **No 3D files and no camera.** The renderer in [`kiln/`](kiln) is written for this store: one large window as the light, soft shadows that get finer with every frame, and glaze that runs thin on edges, gathers in hollows and lets iron specks through.
- **A photo turns into 3D without a jump.** The pictures in `public/products` were taken with the same renderer from the same place.
- **Nobody can change a price in the browser.** The cart holds only the design. Size and price are worked out again from it, and a design that is not possible is left out.

## Show your own WooCommerce products

1. Copy `.env.example` to `.env.local`.
2. Set `WOOCOMMERCE_URL` to the address of your shop, and `NEXT_PUBLIC_CURRENCY` to its currency.
3. Run `npm run build`.

The pages are built from the public WooCommerce Store API, so no secret key is needed. The filter buttons follow your own categories. If the shop does not answer, the build stops and says why.

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command         | What it does                       |
| --------------- | ---------------------------------- |
| `npm test`      | Runs the 67 tests                  |
| `npm run lint`  | Checks the code style              |
| `npm run build` | Writes the finished site to `out/` |

## How it is built

Next.js 16, React 19, TypeScript, Tailwind CSS and three.js. Every page is plain HTML when it arrives, and the 3D part loads after it, so the store opens fast and runs on any host.

```
app/          pages
components/   parts of the pages, and the studio
kiln/         light, clay, glaze, fire and the hands on the wheel
lib/          cart, filters, checkout, catalogue
lib/pot/      the shape: clay, sizes, price, link, work sheet, 3D file
tests/        tests for everything in lib/
```

Three choices worth a look:

- **Money is counted in cents.** Decimal numbers make small mistakes when they are added up.
- **An old cart can't break the shop.** Pieces that no longer exist are left out, and damaged data becomes an empty cart. See [`lib/cart.ts`](lib/cart.ts).
- **One place decides where products come from.** The pages don't know if it is WooCommerce or the sample collection. See [`lib/catalog/`](lib/catalog).

## For your own product

Furniture, lamps, jewellery, frames or cakes work the same way: customers design, the price follows, and the workshop gets a drawing.

Made by **Muhammad Hammad**, full stack developer. See his [other projects](https://github.com/MMHFS-Hub).

## License

[MIT](LICENSE). Use the code as you like. The letters of the Urdu name are from Noto Nastaliq Urdu, under the SIL Open Font License in [`app/fonts`](app/fonts).
