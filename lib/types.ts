import type { GlazeId } from "./pot/glazes";
import type { Pot } from "./pot/pot";

/** A pot and its place on the table, in millimetres from the middle. */
export type Piece = {
  pot: Pot;
  at?: [x: number, z: number];
  /** How high it stands, for pieces that are stacked. */
  lift?: number;
  turn?: number;
  /** Every pot of a series gets its own drops and spots. */
  seed?: number;
};

/** Where the camera stands, in millimetres and degrees, as for the photo. */
export type View = { high: number; far: number; rise: number };

export type Colour = {
  id: string;
  name: string;
  hex: string;
  /** The glaze that colours the page of this piece. */
  glaze?: GlazeId;
  /** The photo. Files of this shop are written without their ending. */
  image: string;
  /** The same piece on a table, in use. */
  use?: string;
  /** What the 3D view shows. Products from WooCommerce only have pictures. */
  pieces?: Piece[];
  view?: View;
};

export type Product = {
  slug: string;
  name: string;
  category: string;
  /** Price in cents. Money is never kept as a decimal number. */
  price: number;
  summary: string;
  details: string[];
  colours: Colour[];
  inStock: boolean;
  /** Set only when few pieces are left. */
  lowStock?: number;
};

export type CartLine = {
  slug: string;
  colourId: string;
  quantity: number;
};
