# Next.js online store

A fast online store you can try right now: filters, product pages, cart and checkout.
It uses sample products, or reads the products of your own WooCommerce shop.

**[Open the live demo](https://mmhfs-hub.github.io/nextjs-woocommerce-store/)**

![The home page of the demo store, with stoneware bowls, mugs and vases](docs/home.webp)

> Demo project. Mitti is a made-up brand, nothing is for sale and no payment is taken.
> The product pictures are 3D renders made for this demo.

## What you can do in it

- Filter by type, search by name or colour, and sort by price
- Change the colour of a piece and see its own picture
- Fill a cart that is still there after you close the browser
- See the delivery cost, and how much is missing for free delivery
- Check out with clear messages when something is not filled in
- Use all of it with a phone, a keyboard or a screen reader

| Product page                                                        | Cart                                                          | On a phone                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------- |
| ![Product page of a moon jar with colour choice](docs/product.webp) | ![Cart with two pieces and the order summary](docs/cart.webp) | ![The shop on a phone](docs/phone.webp) |

## Show your own WooCommerce products

1. Copy `.env.example` to `.env.local`.
2. Set `WOOCOMMERCE_URL` to the address of your shop, and `NEXT_PUBLIC_CURRENCY` to its currency.
3. Run `npm run build`.

The pages are built from the public WooCommerce Store API, so no secret key is needed.
The filter buttons follow your own categories. If the shop does not answer, the build stops and says why.

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command         | What it does                       |
| --------------- | ---------------------------------- |
| `npm test`      | Runs the 34 tests                  |
| `npm run lint`  | Checks the code style              |
| `npm run build` | Writes the finished site to `out/` |

## How it is built

Next.js 16, React 19, TypeScript and Tailwind CSS. Every page is plain HTML when it arrives, so it opens fast and runs on any host.

```
app/          pages
components/   parts of the pages
lib/          cart, filters, checkout and catalogue, without any screen code
tests/        tests for everything in lib/
```

Lighthouse, Google's test for websites, gives the pages 100 of 100 for accessibility, best practices and SEO (tested in December 2026).

Three choices worth a look:

- **Money is counted in cents.** Decimal numbers make small mistakes when they are added up.
- **An old cart can't break the shop.** Pieces that no longer exist are left out, and damaged data becomes an empty cart. See `lib/cart.ts`.
- **One place decides where products come from.** The pages don't know if it is WooCommerce or the sample collection. See `lib/catalog/`.

## What a real shop adds

A payment provider such as Stripe, order emails, stock that updates after each sale, and your own design. I can build that for you.

**Muhammad Hammad**, full stack developer: [Fiverr](https://www.fiverr.com/hammadwebexpert) · [CodesKitchen](https://codeskitchen.com) · [more projects](https://github.com/MMHFS-Hub)

## License

[MIT](LICENSE). Use the code as you like.
