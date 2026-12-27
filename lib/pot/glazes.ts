/** Eight glazes and what fire does to them. Colours are what you see on the finished piece. */

export type GlazeId =
  "chalk" | "olive" | "ink" | "rust" | "sage" | "straw" | "sea" | "petal";

export type Glaze = {
  id: GlazeId;
  name: string;
  /** One sentence for the shop. */
  text: string;
  hex: string;
  /** Where the glaze runs thin: on the rim and on ridges. */
  thin: string;
  /** Where it gathers. */
  thick: string;
  /** 0 is a mirror, 1 is chalk. */
  rough: number;
  specks: { colour: string; amount: number };
  /** How much it runs down the wall, and how cloudy it is. */
  runs: number;
  clouds: number;
};

export const GLAZES: Glaze[] = [
  {
    id: "chalk",
    name: "Chalk",
    text: "Soft white, with iron spots that shine through.",
    hex: "#e4ddd0",
    thin: "#c2a27c",
    thick: "#e9e4d8",
    rough: 0.16,
    specks: { colour: "#4a3626", amount: 1 },
    runs: 0.3,
    clouds: 0.55,
  },
  {
    id: "olive",
    name: "Olive",
    text: "Deep green that turns amber where it runs thin.",
    hex: "#4f5c31",
    thin: "#94713a",
    thick: "#333f1f",
    rough: 0.09,
    specks: { colour: "#23280f", amount: 0.5 },
    runs: 0.95,
    clouds: 0.9,
  },
  {
    id: "ink",
    name: "Ink",
    text: "Blue black, with a brown line on every rim.",
    hex: "#26323c",
    thin: "#6d4a34",
    thick: "#161f28",
    rough: 0.085,
    specks: { colour: "#8b969c", amount: 0.35 },
    runs: 1,
    clouds: 0.8,
  },
  {
    id: "rust",
    name: "Rust",
    text: "Iron red that gets darker on every ridge.",
    hex: "#94432a",
    thin: "#4d2118",
    thick: "#a65330",
    rough: 0.13,
    specks: { colour: "#3a170d", amount: 0.7 },
    runs: 0.55,
    clouds: 0.8,
  },
  {
    id: "sage",
    name: "Sage",
    text: "A quiet grey green with a satin skin.",
    hex: "#8b9a80",
    thin: "#c0b390",
    thick: "#76876d",
    rough: 0.2,
    specks: { colour: "#3f4633", amount: 0.95 },
    runs: 0.45,
    clouds: 0.8,
  },
  {
    id: "straw",
    name: "Straw",
    text: "The yellow of dry grass, with a toasted rim.",
    hex: "#b5ad7f",
    thin: "#8f6b3c",
    thick: "#a49d6c",
    rough: 0.17,
    specks: { colour: "#564a28", amount: 0.85 },
    runs: 0.7,
    clouds: 0.8,
  },
  {
    id: "sea",
    name: "Sea",
    text: "Blue green like glass, darkest where it gathers.",
    hex: "#3f7475",
    thin: "#9a7f55",
    thick: "#265557",
    rough: 0.08,
    specks: { colour: "#17302f", amount: 0.4 },
    runs: 1.25,
    clouds: 1,
  },
  {
    id: "petal",
    name: "Petal",
    text: "Pale pink with a warm brown edge.",
    hex: "#cfa294",
    thin: "#a5664c",
    thick: "#d6ada0",
    rough: 0.22,
    specks: { colour: "#6d3f2f", amount: 0.95 },
    runs: 0.3,
    clouds: 0.7,
  },
];

export const glazeOf = (id: GlazeId) =>
  GLAZES.find((glaze) => glaze.id === id) ?? GLAZES[0];
