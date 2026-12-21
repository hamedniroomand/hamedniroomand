/** A calm reading speed for technical text, in words per minute. */
export const WORDS_PER_MINUTE = 200;

/** Counts the words of a text. A number such as `8.5s` or `36→97` is one word. */
export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** The time to read a number of words, in whole seconds. */
export function readSeconds(words: number): number {
  return Math.round((Math.max(words, 0) / WORDS_PER_MINUTE) * 60);
}

/** Formats seconds as a clock, for example `03:20`. */
export function formatClock(seconds: number): string {
  const total = Math.max(Math.round(seconds), 0);
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

/** The read cost of a section, for example `140 words · 42 s`. */
export function readCost(words: number): string {
  const seconds = readSeconds(words);
  const time = seconds < 60 ? `${seconds} s` : `${Math.round(seconds / 6) / 10} min`;
  return `${words} words · ${time}`;
}
