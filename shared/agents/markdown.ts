import { oneLine } from './text.ts';

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const INLINE_CODE = /(`+[^`\n]+`+)/;
const TAG = /<\/?[a-zA-Z][^<>]*>/g;
/** Marks a place where the cleaner took an HTML tag out. The cleaner removes each mark at the end. */
const MARK = '\u0000';

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
};

/**
 * Changes the prose of a Markdown text and leaves each fenced code block as it is.
 * Code can hold `<` and `#` characters that are not HTML and not headings.
 */
function mapProse(markdown: string, change: (prose: string) => string): string {
  const out: string[] = [];
  let prose: string[] = [];
  let fence: string | undefined;
  const flush = (): void => {
    if (prose.length > 0) out.push(change(prose.join('\n')));
    prose = [];
  };
  for (const line of markdown.split('\n')) {
    const marker = FENCE.exec(line)?.[1];
    if (fence === undefined) {
      if (marker === undefined) prose.push(line);
      else {
        flush();
        fence = marker;
        out.push(line);
      }
      continue;
    }
    out.push(line);
    if (marker?.startsWith(fence) && line.trim() === marker) fence = undefined;
  }
  flush();
  return out.join('\n');
}

/** Changes the text between the inline code spans and leaves each span as it is. */
function outsideInlineCode(prose: string, change: (text: string) => string): string {
  return prose
    .split(INLINE_CODE)
    .map((part, index) => (index % 2 === 1 ? part : change(part)))
    .join('');
}

/** An HTML link becomes a Markdown link. A link around an image has no text, so it goes away. */
function anchor(href: string, inner: string): string {
  const label = oneLine(inner.replace(TAG, ''));
  if (label === '') return MARK;
  return /^(?:https?:|mailto:)/.test(href) ? `${MARK}[${label}](${href})` : `${MARK}${label}`;
}

function heading(level: string, inner: string): string {
  return `${MARK}\n${'#'.repeat(Number(level))} ${oneLine(inner.replace(TAG, ''))}\n`;
}

/** The lines inside an HTML block lose their indent. Markdown reads four spaces as code. */
function block(inner: string): string {
  return `${MARK}${inner
    .split('\n')
    .map(line => line.trim())
    .join('\n')}`;
}

function stripHtml(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, MARK)
    .replace(/<(p|div|center)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_match, _tag: string, inner: string) =>
      block(inner),
    )
    .replace(/<(https?:\/\/[^\s<>]+|[^\s<>@]+@[^\s<>]+)>/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[\s*\]\([^)]*\)/g, '')
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_match, level: string, inner: string) =>
      heading(level, inner),
    )
    .replace(
      /<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi,
      (_match, href: string, inner: string) => anchor(href, inner),
    )
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(TAG, MARK)
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g, entity => ENTITIES[entity]!);
}

/** A line that started with an HTML tag was part of an HTML block, so it loses its indent. */
function tidyLine(line: string): string {
  if (!line.includes(MARK)) return line.trimEnd();
  const text = line.replaceAll(MARK, '');
  return line.trimStart().startsWith(MARK) ? text.trim() : text.trimEnd();
}

function cleanProse(prose: string): string {
  return outsideInlineCode(prose, stripHtml).split('\n').map(tidyLine).join('\n');
}

/**
 * Makes a Markdown text easy to read for a program.
 * A README from GitHub holds HTML, badges and images. The result has none of them:
 * an HTML heading becomes a Markdown heading, an HTML link becomes a Markdown link,
 * and every other tag goes away while its text stays. Code is not changed.
 */
export function cleanMarkdown(markdown: string): string {
  return mapProse(markdown.replace(/\r\n?/g, '\n'), cleanProse)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Moves each heading down by some levels, so a text fits under the heading of its section. */
export function shiftHeadings(markdown: string, levels: number): string {
  return mapProse(markdown, prose =>
    prose.replace(/^(#{1,6})(?=\s)/gm, hashes => '#'.repeat(Math.min(6, hashes.length + levels))),
  );
}

/** Removes the title when a text starts with one. The section that holds the text has the name. */
export function dropTitle(markdown: string): string {
  return markdown.replace(/^#\s[^\n]*\n*/, '');
}

/** Plain text for search: the words of a Markdown text with no marks around them. */
export function markdownToText(markdown: string): string {
  return oneLine(
    cleanMarkdown(markdown)
      .replace(/^\s{0,3}(?:`{3,}|~{3,}).*$/gm, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s{0,3}>\s?/gm, '')
      .replace(/(^|\s):?-{3,}:?(?=\s|$)/gm, '$1')
      .replace(/\|/g, ' ')
      .replace(/\*\*|`/g, ''),
  );
}
