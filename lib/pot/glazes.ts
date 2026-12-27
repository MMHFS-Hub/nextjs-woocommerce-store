/** Six glazes and what fire does to them. Colours are what you see on the finished piece. */

export type GlazeId =
  "chalk" | "olive" | "ink" | "rust" | "sage" | "straw" | "sea" | "petal";

export type Glaze = {
  id: GlazeId;
  name: string;
  hex: string;
  /** Where the glaze runs thin: on the rim and on ridges. */
  thin: string;
  /** Where it gathers. */
  thick: string;
  /** 0 is a mirror, 1 is chalk. */
  rough: number;
  specks: { colour: string; amount: number };
};

export const GLAZES: Glaze[] = [
  {
    id: "chalk",
    name: "Chalk",
    hex: "#e4ddd0",
    thin: "#c2a27c",
    thick: "#e9e4d8",
    rough: 0.2,
    specks: { colour: "#5b4a38", amount: 0.55 },
  },
  {
    id: "olive",
    name: "Olive",
    hex: "#4f5c31",
    thin: "#94713a",
    thick: "#333f1f",
    rough: 0.12,
    specks: { colour: "#23280f", amount: 0.4 },
  },
  {
    id: "ink",
    name: "Ink",
    hex: "#26323c",
    thin: "#6d4a34",
    thick: "#161f28",
    rough: 0.13,
    specks: { colour: "#7f8a90", amount: 0.22 },
  },
  {
    id: "rust",
    name: "Rust",
    hex: "#b4532c",
    thin: "#6a2f1b",
    thick: "#c2602f",
    rough: 0.2,
    specks: { colour: "#4d2012", amount: 0.5 },
  },
  {
    id: "sage",
    name: "Sage",
    hex: "#8b9a80",
    thin: "#c0b390",
    thick: "#76876d",
    rough: 0.3,
    specks: { colour: "#454c38", amount: 0.5 },
  },
  {
    id: "straw",
    name: "Straw",
    hex: "#b5ad7f",
    thin: "#8f6b3c",
    thick: "#a49d6c",
    rough: 0.24,
    specks: { colour: "#5d5430", amount: 0.45 },
  },
  {
    id: "sea",
    name: "Sea",
    hex: "#3f7475",
    thin: "#9a7f55",
    thick: "#265557",
    rough: 0.1,
    specks: { colour: "#1b3637", amount: 0.3 },
  },
  {
    id: "petal",
    name: "Petal",
    hex: "#cfa294",
    thin: "#a5664c",
    thick: "#d6ada0",
    rough: 0.34,
    specks: { colour: "#80503e", amount: 0.45 },
  },
];

export const glazeOf = (id: GlazeId) =>
  GLAZES.find((glaze) => glaze.id === id) ?? GLAZES[0];
