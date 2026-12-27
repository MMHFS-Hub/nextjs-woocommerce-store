# Mitti: a stoneware store that you can pour a glaze over

Pick a glaze and it runs down the whole first screen. The pots, the table, the header, the buttons and the footer take on its colour. Every piece turns in live 3D, in the same light as its photo. And if nothing fits, customers shape their own on a potter's wheel.

**[Open the live store](https://mmhfs-hub.github.io/nextjs-woocommerce-store/)**

![Rust red glaze runs over a table of blue-green pots, a vase is turned in 3D, and clay is shaped on a potter's wheel](docs/mitti.webp)

> Demo project. Mitti is a made-up brand, nothing is for sale and no payment is taken.

## What customers can do

- **Pour one of eight glazes** over the whole shop
- **Turn every piece in 3D**, watch a new glaze run over it, and see how large it is
- **Make their own piece:** shape the clay, glaze it, fire it at 1,240 °C and order it. Size, volume, weight and price change with every touch
- **Shop as usual:** a menu with photos, search, a cart that slides in, checkout and help pages, on a phone too

|                                                       |                                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| ![The first page in ink blue](docs/home.webp)         | ![The collection, photos from edge to edge](docs/collection.webp)               |
| ![A product page with a mug in 3D](docs/product.webp) | ![The studio with a wet clay vase on the wheel](docs/studio.webp)               |
| ![The cart, open beside the shop](docs/cart.webp)     | ![The work sheet of an order, with a cut through the vase](docs/worksheet.webp) |

## Photo and 3D are the same piece

Most shops show a photo, and next to it a 3D model that looks a little like it. Here nobody can see where the photo ends and the 3D begins.

- **One set of numbers.** A pot is 17 numbers: how wide it is at 17 heights. The photos, the 3D view, the price, the volume, the drawing in the cart, the work sheet and the file for a 3D printer are all worked out from them. See [`lib/pot/`](lib/pot).
- **One glaze.** The photos are rendered in Blender, the 3D view in the browser. Both paint the glaze with the same formula, so every drop and every iron spot is where it is in the photo. See [`kiln/glaze.ts`](kiln/glaze.ts).
- **One light.** Low sun, a blue sky, and paper that sends its own colour back into the shadows. The shader is written for this store. See [`kiln/glsl.ts`](kiln/glsl.ts).
- **One camera.** The 3D view starts from the place where the photo was taken, so it takes over without a jump.

## What the maker gets

An order for an own piece carries the whole design. The store turns it into a work sheet: a cut through the wall, the size at rim, neck, belly and foot, the larger size on the wheel because clay shrinks, how much clay to weigh, and how deep to dip. Size and price are worked out again from the design, so nobody can change them in the browser.

## Show your own WooCommerce products

1. Copy `.env.example` to `.env.local`.
2. Set `WOOCOMMERCE_URL` to the address of your shop, and `NEXT_PUBLIC_CURRENCY` to its currency.
3. Run `npm run build`.

The pages are built from the public WooCommerce Store API, so no secret key is needed. Menu, search and shop pages follow your own categories. If the shop does not answer, the build stops and says why.

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command         | What it does                       |
| --------------- | ---------------------------------- |
| `npm test`      | Runs the 85 tests                  |
| `npm run lint`  | Checks the code style              |
| `npm run build` | Writes the finished site to `out/` |

## How it is built

Next.js 16, React 19, TypeScript, Tailwind CSS and three.js. Every page is plain HTML when it arrives, and the 3D part loads after it, so the store opens fast and runs on any host.

```
app/          pages
components/   parts of the pages, and the studio
kiln/         light, clay, glaze, fire, and the glaze that runs over the page
lib/          cart, search, checkout, catalogue
lib/pot/      the shape: clay, sizes, price, link, work sheet, 3D file
tests/        tests for everything in lib/, and for missing photos
```

Three choices worth a look:

- **Six colours make a page.** Each glaze is a handful of CSS variables. The page fades from one to the next, and nothing else has to know about it. See [`app/globals.css`](app/globals.css).
- **An old cart can't break the shop.** Pieces that no longer exist are left out, and damaged data becomes an empty cart. See [`lib/cart.ts`](lib/cart.ts).
- **One place decides where products come from.** The pages don't know if it is WooCommerce or the sample collection. See [`lib/catalog/`](lib/catalog).

## For your own product

Furniture, lamps, jewellery, frames or cakes work the same way: customers design, the price follows, and the workshop gets a drawing.

Made by **Muhammad Hammad**, full stack developer. See his [other projects](https://github.com/MMHFS-Hub).

## License

[MIT](LICENSE). Use the code as you like. The letters of the Urdu name are from Noto Nastaliq Urdu, under the SIL Open Font License in [`app/fonts`](app/fonts).
