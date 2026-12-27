/**
 * Adds the base path to a file in /public.
 * GitHub Pages serves this site from a folder, not from the domain root.
 */
export function asset(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
