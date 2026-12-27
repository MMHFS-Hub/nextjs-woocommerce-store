import { asset } from "../asset";
import { glazeOf, type GlazeId } from "../pot/glazes";
import type { Pot } from "../pot/pot";
import { scaled, SHAPES, type ShapeName } from "../pot/shapes";
import type { Colour, Piece, Product, View } from "../types";

type Dip = [glaze: GlazeId, depth: number];

const pot = (shape: ShapeName, glaze: GlazeId, dip?: Dip, by = 1): Pot => ({
  ...(by === 1 ? SHAPES[shape] : scaled(SHAPES[shape], by)),
  glaze,
  dip: dip ? { glaze: dip[0], depth: dip[1] } : null,
});

/** How a piece was photographed: the camera, and how the first pot stood. */
type Shot = { view: View; turn: number; seed: number };
const shot = (
  high: number,
  far: number,
  rise: number,
  seed: number,
  turn = 0,
): Shot => ({ view: { high, far, rise }, seed, turn: -turn });

const SHOTS = {
  vase: shot(124, 1240, 11, 3, 0.6),
  mug: shot(50, 740, 17, 5, 0.42),
  jar: shot(92, 1140, 13, 8, 1),
  bottle: shot(114, 1180, 11, 14, 2),
  plate: shot(16, 1220, 36, 20, 0.4),
  tea: shot(42, 790, 20, 11, 1),
  planter: shot(86, 1140, 14, 41, 1),
  dish: shot(32, 1260, 28, 45, 1),
  bowls: shot(46, 960, 24, 50),
  tumblers: shot(46, 900, 16, 60),
};

/** One colour of a product: its picture and the pieces for the 3D view. */
const colour = (
  product: keyof typeof SHOTS,
  id: string,
  name: string,
  pieces: Piece[],
): Colour => ({
  id,
  name,
  hex: glazeOf(pieces[0].pot.glaze).hex,
  glaze: pieces[0].pot.glaze,
  image: asset(`/products/${product}-${id}`),
  pieces,
  view: SHOTS[product].view,
});

const single = (
  product: keyof typeof SHOTS,
  shape: ShapeName,
  list: [GlazeId, string, Dip?][],
) =>
  list.map(([glaze, name, dip], i) =>
    colour(product, dip ? `${glaze}-${dip[0]}` : glaze, name, [
      {
        pot: pot(shape, glaze, dip),
        turn: SHOTS[product].turn,
        seed: SHOTS[product].seed + i,
      },
    ]),
  );

/** Three bowls, one inside the other. */
const nested = (seed: number, glazes: [GlazeId, GlazeId, GlazeId]): Piece[] =>
  [1, 0.83, 0.67].map((by, i) => ({
    pot: pot("bowl", glazes[i], undefined, by),
    lift: [0, 13, 25][i],
    turn: i * -1.7,
    seed: seed + i,
  }));

const pair = (
  seed: number,
  left: GlazeId,
  right: GlazeId,
  dip?: Dip,
): Piece[] => [
  { pot: pot("tumbler", left, dip), at: [-47, 14], turn: 0, seed },
  { pot: pot("tumbler", right, dip), at: [47, -18], turn: -2, seed: seed + 1 },
];

/** The first colour of every piece was also photographed in use. */
const withUse = (file: string, [first, ...rest]: Colour[]): Colour[] => [
  { ...first, use: asset(`/products/${file}-use`) },
  ...rest,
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
      "Glazed inside, so it holds water",
      "Fine iron specks: no two are the same",
    ],
    colours: withUse(
      "vase",
      single("vase", "vase", [
        ["olive", "Olive, dipped in chalk", ["chalk", 0.4]],
        ["chalk", "Chalk"],
        ["ink", "Ink"],
      ]),
    ),
    inStock: true,
  },
  {
    slug: "large-mug",
    name: "Large mug",
    category: "Mugs and cups",
    price: 28_00,
    summary: "A large morning mug, with a handle that fits four fingers.",
    details: [
      "Safe in the dishwasher and microwave",
      "Thick wall that keeps coffee hot",
    ],
    colours: withUse(
      "mug",
      single("mug", "mug", [
        ["chalk", "Chalk, dipped in rust", ["rust", 0.45]],
        ["olive", "Olive"],
        ["sea", "Sea"],
      ]),
    ),
    inStock: true,
  },
  {
    slug: "moon-jar",
    name: "Moon jar",
    category: "Vases",
    price: 88_00,
    summary: "A round jar made of two halves, joined by hand.",
    details: [
      "Glazed inside, so it holds water",
      "The deep glaze shows the window it stands at",
    ],
    colours: withUse(
      "jar",
      single("jar", "jar", [
        ["ink", "Ink"],
        ["chalk", "Chalk"],
        ["sage", "Sage"],
      ]),
    ),
    inStock: true,
    lowStock: 3,
  },
  {
    slug: "bottle-vase",
    name: "Bottle vase",
    category: "Vases",
    price: 56_00,
    summary: "A heavy base and a slim neck, for a single stem.",
    details: [
      "Glazed inside, so it holds water",
      "Heavy enough to stay up with a long branch",
    ],
    colours: withUse(
      "bottle",
      single("bottle", "bottle", [
        ["rust", "Rust"],
        ["sea", "Sea, dipped in straw", ["straw", 0.42]],
        ["chalk", "Chalk"],
      ]),
    ),
    inStock: true,
  },
  {
    slug: "tumblers",
    name: "Tumblers, set of 2",
    category: "Mugs and cups",
    price: 34_00,
    summary: "Two cups without handles, for water, tea or a small dessert.",
    details: [
      "9 cm high, each holds 260\u00a0ml",
      "Safe in the dishwasher and microwave",
      "Two glazes in every set",
    ],
    colours: withUse("tumblers", [
      colour("tumblers", "petal", "Petal and rust", pair(60, "petal", "rust")),
      colour(
        "tumblers",
        "straw",
        "Straw and chalk",
        pair(62, "straw", "chalk"),
      ),
      colour(
        "tumblers",
        "ink",
        "Ink, dipped in sea",
        pair(64, "ink", "ink", ["sea", 0.5]),
      ),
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
      "The largest is 17\u00a0cm wide and 7\u00a0cm high",
      "Safe in the oven up to 220\u00a0°C",
      "Three matching glazes in every set",
    ],
    colours: withUse("bowls", [
      colour(
        "bowls",
        "sage",
        "Sage mix",
        nested(50, ["sage", "chalk", "straw"]),
      ),
      colour("bowls", "ink", "Ink mix", nested(53, ["ink", "sea", "chalk"])),
      colour(
        "bowls",
        "rust",
        "Rust mix",
        nested(56, ["rust", "petal", "chalk"]),
      ),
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
      "Safe in the dishwasher and microwave",
      "Stacks without scratching",
    ],
    colours: withUse(
      "plate",
      single("plate", "plate", [
        ["sea", "Sea"],
        ["petal", "Petal"],
        ["chalk", "Chalk"],
      ]),
    ),
    inStock: true,
  },
  {
    slug: "tea-bowl",
    name: "Tea bowl",
    category: "Mugs and cups",
    price: 32_00,
    summary: "Held with two hands. Small enough for tea, wide enough for soup.",
    details: [
      "Safe in the dishwasher and microwave",
      "The bare foot shows the clay",
    ],
    colours: withUse(
      "tea",
      single("tea", "teaBowl", [
        ["straw", "Straw, dipped in ink", ["ink", 0.36]],
        ["sage", "Sage"],
        ["rust", "Rust"],
      ]),
    ),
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
      "Fits a pot of 15\u00a0cm",
      "Glazed inside, so the shelf stays dry",
    ],
    colours: withUse(
      "planter",
      single("planter", "planter", [
        ["olive", "Olive"],
        ["sage", "Sage, dipped in chalk", ["chalk", 0.3]],
        ["petal", "Petal"],
      ]),
    ),
    inStock: true,
  },
  {
    slug: "serving-dish",
    name: "Serving dish",
    category: "Bowls and plates",
    price: 78_00,
    summary: "For a salad, a cake, or all the fruit of the week.",
    details: [
      "Safe in the oven up to 220\u00a0°C",
      "Goes from the oven straight to the table",
    ],
    colours: withUse(
      "dish",
      single("dish", "dish", [
        ["rust", "Rust"],
        ["sea", "Sea"],
        ["chalk", "Chalk, dipped in olive", ["olive", 0.3]],
      ]),
    ),
    inStock: true,
  },
];
