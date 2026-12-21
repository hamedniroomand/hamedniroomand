/**
 * How much of the home page a visitor wants to read.
 * `q` is the 30-second brief, `d` is the default page and `v` is everything.
 */
export const DEPTHS = ['q', 'd', 'v'] as const;
export type Depth = (typeof DEPTHS)[number];
export const DEFAULT_DEPTH: Depth = 'd';
export const DEPTH_STORAGE_KEY = 'cv:depth';
/** The query parameter that opens the page at a depth, for a link that someone shares. */
export const DEPTH_QUERY = 'depth';

export function isDepth(value: unknown): value is Depth {
  return typeof value === 'string' && (DEPTHS as readonly string[]).includes(value);
}

/** Reads a depth from a stored or shared value. Anything else gives the default depth. */
export function parseDepth(value: unknown): Depth {
  return isDepth(value) ? value : DEFAULT_DEPTH;
}
