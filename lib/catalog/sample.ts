import { asset } from "../asset";
import type { Product } from "../types";

const HEX = {
  chalk: "#e4ddd0",
  olive: "#4f5c31",
  ink: "#26323c",
  rust: "#b4532c",
  sage: "#8b9a80",
  straw: "#b5ad7f",
} as const;

type ColourId = keyof typeof HEX;

const colour = (product: string, id: ColourId, name: string) => ({
  id,
  name,
  hex: HEX[id],
  image: asset(`/products/${product}-${id}.webp`),
});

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
    colours: [
      colour("vase", "chalk", "Chalk"),
      colour("vase", "olive", "Olive"),
      colour("vase", "ink", "Ink"),
    ],
    inStock: true,
  },
  {
    slug: "large-mug",
    name: "Large mug",
    category: "Mugs",
    price: 28_00,
    summary: "Holds 400 ml, with a handle that fits four fingers.",
    details: [
      "10 cm high, holds 400 ml",
      "Safe in the dishwasher and microwave",
      "Thick wall that keeps coffee hot",
    ],
    colours: [
      colour("mug", "olive", "Olive"),
      colour("mug", "chalk", "Chalk"),
      colour("mug", "rust", "Rust"),
    ],
    inStock: true,
  },
  {
    slug: "nesting-bowls",
    name: "Nesting bowls, set of 3",
    category: "Bowls",
    price: 72_00,
    summary: "Three bowls that stack into the space of one.",
    details: [
      "17 cm wide, 7 cm deep",
      "Safe in the oven up to 220 °C",
      "Three matching glazes in every set",
    ],
    colours: [
      colour("bowls", "sage", "Sage mix"),
      colour("bowls", "ink", "Ink mix"),
      colour("bowls", "rust", "Rust mix"),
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
      "The seam in the middle is part of the design",
    ],
    colours: [
      colour("jar", "ink", "Ink"),
      colour("jar", "chalk", "Chalk"),
      colour("jar", "sage", "Sage"),
    ],
    inStock: true,
    lowStock: 3,
  },
  {
    slug: "tumblers",
    name: "Tumblers, set of 2",
    category: "Cups",
    price: 34_00,
    summary: "Two cups without handles, for water, tea or a small dessert.",
    details: [
      "9 cm high, each holds 250 ml",
      "Safe in the dishwasher and microwave",
      "Two glazes in every set",
    ],
    colours: [
      colour("tumblers", "straw", "Chalk and straw"),
      colour("tumblers", "ink", "Ink and sand"),
      colour("tumblers", "olive", "Olive and sage"),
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
    colours: [
      colour("bottle", "rust", "Rust"),
      colour("bottle", "olive", "Olive"),
      colour("bottle", "chalk", "Chalk"),
    ],
    inStock: true,
  },
];
