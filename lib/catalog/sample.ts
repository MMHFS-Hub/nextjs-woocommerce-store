import { asset } from "../asset";
import { glazeOf, type GlazeId } from "../pot/glazes";
import type { Pot } from "../pot/pot";
import { scaled, SHAPES, type ShapeName } from "../pot/shapes";
import type { Colour, Piece, Product } from "../types";

type Dip = [glaze: GlazeId, depth: number];

const pot = (shape: ShapeName, glaze: GlazeId, dip?: Dip, by = 1): Pot => ({
  ...(by === 1 ? SHAPES[shape] : scaled(SHAPES[shape], by)),
  glaze,
  dip: dip ? { glaze: dip[0], depth: dip[1] } : null,
});

/** One colour of a product: its picture and the pieces for the 3D view. */
const colour = (
  product: string,
  id: string,
  name: string,
  pieces: Piece[],
): Colour => ({
  id,
  name,
  hex: glazeOf(pieces[0].pot.glaze).hex,
  image: asset(`/products/${product}-${id}.webp`),
  pieces,
});

const single = (
  product: string,
  shape: ShapeName,
  list: [GlazeId, string, Dip?][],
) =>
  list.map(([glaze, name, dip]) =>
    colour(product, dip ? `${glaze}-${dip[0]}` : glaze, name, [
      { pot: pot(shape, glaze, dip), turn: shape === "mug" ? -0.35 : 0 },
    ]),
  );

/** Three bowls, one inside the other. */
const nested = (glazes: [GlazeId, GlazeId, GlazeId]): Piece[] =>
  [1, 0.83, 0.67].map((by, i) => ({
    pot: pot("bowl", glazes[i], undefined, by),
    lift: [0, 13, 25][i],
  }));

const pair = (left: GlazeId, right: GlazeId, dip?: Dip): Piece[] => [
  { pot: pot("tumbler", left, dip), at: [-49, 12] },
  { pot: pot("tumbler", right, dip), at: [47, -14], turn: 2 },
];

/** Sample collection. Mitti is a made-up brand, and nothing here is for sale. */
export const sampleProducts: Product[] = [
  {
    slug: "tall-vase",
    name: "Tall vase",
    category: "Vases",
    price: 64_00,
    summary: "A narrow neck that holds three stems upright, or one branch.",
    details: [
      "24 cm high, 12 cm wide",
      "Glazed inside, so it holds water",
      "Fine iron specks: no two are the same",
    ],
    colours: single("vase", "vase", [
      ["olive", "Olive, dipped in chalk", ["chalk", 0.4]],
      ["chalk", "Chalk"],
      ["ink", "Ink"],
    ]),
    inStock: true,
  },
  {
    slug: "large-mug",
    name: "Large mug",
    category: "Mugs and cups",
    price: 28_00,
    summary: "Holds 400 ml, with a handle that fits four fingers.",
    details: [
      "10 cm high, holds 400 ml",
      "Safe in the dishwasher and microwave",
      "Thick wall that keeps coffee hot",
    ],
    colours: single("mug", "mug", [
      ["olive", "Olive"],
      ["chalk", "Chalk, dipped in rust", ["rust", 0.45]],
      ["sea", "Sea"],
    ]),
    inStock: true,
  },
  {
    slug: "nesting-bowls",
    name: "Nesting bowls, set of 3",
    category: "Bowls and plates",
    price: 72_00,
    summary: "Three bowls that stack into the space of one.",
    details: [
      "The largest is 17 cm wide and 7 cm high",
      "Safe in the oven up to 220 °C",
      "Three matching glazes in every set",
    ],
    colours: [
      colour("bowls", "sage", "Sage mix", nested(["sage", "chalk", "straw"])),
      colour("bowls", "ink", "Ink mix", nested(["ink", "sea", "chalk"])),
      colour("bowls", "rust", "Rust mix", nested(["rust", "petal", "chalk"])),
    ],
    inStock: true,
  },
  {
    slug: "moon-jar",
    name: "Moon jar",
    category: "Vases",
    price: 88_00,
    summary: "A round jar made of two halves, joined by hand.",
    details: [
      "18 cm high, 18 cm wide",
      "Glazed inside, so it holds water",
      "The deep glaze shows the window it stands at",
    ],
    colours: single("jar", "jar", [
      ["ink", "Ink"],
      ["chalk", "Chalk"],
      ["sage", "Sage"],
    ]),
    inStock: true,
    lowStock: 3,
  },
  {
    slug: "tumblers",
    name: "Tumblers, set of 2",
    category: "Mugs and cups",
    price: 34_00,
    summary: "Two cups without handles, for water, tea or a small dessert.",
    details: [
      "9 cm high, each holds 250 ml",
      "Safe in the dishwasher and microwave",
      "Two glazes in every set",
    ],
    colours: [
      colour("tumblers", "straw", "Straw and chalk", pair("straw", "chalk")),
      colour(
        "tumblers",
        "ink",
        "Ink, dipped in sea",
        pair("ink", "ink", ["sea", 0.5]),
      ),
      colour("tumblers", "petal", "Petal and rust", pair("petal", "rust")),
    ],
    inStock: true,
  },
  {
    slug: "bottle-vase",
    name: "Bottle vase",
    category: "Vases",
    price: 56_00,
    summary: "A heavy base and a slim neck, for a single stem.",
    details: [
      "22 cm high, 11 cm wide",
      "Glazed inside, so it holds water",
      "Heavy enough to stay up with a long branch",
    ],
    colours: single("bottle", "bottle", [
      ["rust", "Rust"],
      ["sea", "Sea, dipped in straw", ["straw", 0.42]],
      ["chalk", "Chalk"],
    ]),
    inStock: true,
  },
  {
    slug: "dinner-plate",
    name: "Dinner plate",
    category: "Bowls and plates",
    price: 38_00,
    summary: "Wide and flat, with an edge that keeps the sauce in.",
    details: [
      "27 cm wide, 3 cm high",
      "Safe in the dishwasher and microwave",
      "Stacks without scratching",
    ],
    colours: single("plate", "plate", [
      ["petal", "Petal"],
      ["chalk", "Chalk"],
      ["ink", "Ink"],
    ]),
    inStock: true,
  },
  {
    slug: "tea-bowl",
    name: "Tea bowl",
    category: "Mugs and cups",
    price: 32_00,
    summary: "Held with two hands. Small enough for tea, wide enough for soup.",
    details: [
      "8 cm high, 12 cm wide, holds 450 ml",
      "Safe in the dishwasher and microwave",
      "The bare foot shows the clay",
    ],
    colours: single("tea", "teaBowl", [
      ["straw", "Straw, dipped in ink", ["ink", 0.36]],
      ["sage", "Sage"],
      ["rust", "Rust"],
    ]),
    inStock: true,
  },
  {
    slug: "serving-dish",
    name: "Serving dish",
    category: "Bowls and plates",
    price: 78_00,
    summary: "For a salad, a cake, or all the fruit of the week.",
    details: [
      "28 cm wide, 6 cm high",
      "Safe in the oven up to 220 °C",
      "Goes from the oven straight to the table",
    ],
    colours: single("dish", "dish", [
      ["sea", "Sea"],
      ["chalk", "Chalk, dipped in olive", ["olive", 0.3]],
      ["rust", "Rust"],
    ]),
    inStock: true,
  },
  {
    slug: "planter",
    name: "Planter",
    category: "Vases",
    price: 69_00,
    summary:
      "Room for a plant that wants to grow, with a strong rim to lift it.",
    details: [
      "17 cm high, 18 cm wide",
      "Fits a pot of 15 cm",
      "Glazed inside, so the shelf stays dry",
    ],
    colours: single("planter", "planter", [
      ["sage", "Sage, dipped in chalk", ["chalk", 0.3]],
      ["ink", "Ink"],
      ["petal", "Petal"],
    ]),
    inStock: true,
  },
];
