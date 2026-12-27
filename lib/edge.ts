/**
 * The empty space that the typeface leaves in front of a letter, in em.
 * Large headings are moved by it, so that their ink starts exactly on the line
 * where the small text starts.
 */
const BEFORE: Record<string, number> = {
  A: 0.031,
  B: 0.063,
  C: 0.033,
  D: 0.063,
  E: 0.057,
  G: 0.033,
  L: 0.063,
  M: 0.063,
  N: 0.065,
  H: 0.063,
  O: 0.033,
  P: 0.063,
  R: 0.063,
  S: 0.03,
  T: 0.035,
  V: 0.043,
  W: 0.038,
  Y: 0.045,
  f: 0.017,
  t: 0.009,
};

export const edge = (text: string) => ({
  marginInlineStart: `${-(BEFORE[text[0]] ?? 0.045)}em`,
});
