/** Puts a text on one line. Each run of spaces and line breaks becomes one space. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The first sentence of the first paragraph. A text with no full stop comes back whole. */
export function firstSentence(text: string): string {
  const paragraph = oneLine(text.trim().split(/\n{2,}/, 1)[0]!);
  return /^(.+?[.!?])(?:\s|$)/.exec(paragraph)?.[1] ?? paragraph;
}

/** The number of columns a text takes in a terminal. Each character counts as one column. */
export function textWidth(text: string): number {
  return Array.from(text).length;
}

/** Adds spaces at the end until the text is `width` columns wide. */
export function padColumns(text: string, width: number): string {
  return `${text}${' '.repeat(Math.max(0, width - textWidth(text)))}`;
}

/** Cuts a text that is too wide and puts `…` at the end. */
export function truncate(text: string, width: number): string {
  const chars = Array.from(text);
  if (chars.length <= width) return text;
  return `${chars
    .slice(0, Math.max(0, width - 1))
    .join('')
    .trimEnd()}…`;
}

function splitLongWord(word: string, width: number): string[] {
  const chars = Array.from(word);
  const parts: string[] = [];
  for (let start = 0; start < chars.length; start += width)
    parts.push(chars.slice(start, start + width).join(''));
  return parts;
}

/**
 * Breaks a text into lines of at most `width` columns.
 * A break goes between words. A word that is wider than a line is cut, so no line is too wide.
 * A text with no words is one empty line.
 */
export function wrapText(text: string, width: number): string[] {
  const limit = Math.max(1, width);
  const words = oneLine(text)
    .split(' ')
    .filter(Boolean)
    .flatMap(word => splitLongWord(word, limit));
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (line === '') line = word;
    else if (textWidth(line) + 1 + textWidth(word) <= limit) line = `${line} ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  return [...lines, line];
}

/**
 * Wraps a text for a block that starts some columns in.
 * The first line starts with `first`. Each line after it starts with `rest`.
 */
export function wrapIndented(text: string, width: number, first: string, rest = first): string[] {
  const room = width - Math.max(textWidth(first), textWidth(rest));
  return wrapText(text, room).map((line, index) => `${index === 0 ? first : rest}${line}`);
}
