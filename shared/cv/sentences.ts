/**
 * The first sentences of a paragraph, for a place with room for a short version only.
 * A sentence ends at a full stop, a question mark or an exclamation mark before a capital.
 */
export function leadSentences(text: string, count: number): string {
  const sentences = text
    .trim()
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z])/);
  return sentences.slice(0, Math.max(count, 1)).join(' ');
}
