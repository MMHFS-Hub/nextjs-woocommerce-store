export type Colour = {
  id: string;
  name: string;
  hex: string;
  image: string;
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
