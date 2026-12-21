import { describe, expect, it } from 'vite-plus/test';

import { cleanMarkdown, dropTitle, markdownToText, shiftHeadings } from '#shared/agents/markdown';

const README = `<p align="center">
  <img src="./logo.svg" width="96" alt="logo">
</p>

<h1 align="center">layerscope</h1>

<p align="center">
    A linter for Nuxt layers.<br>
    Auto-imports included.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/x"><img src="https://img.shields.io/npm/v/x" alt="npm"></a>
  <a href="https://example.com/docs"><strong>Read the docs</strong></a>
  <a href="./LICENSE">MIT license</a>
</p>

<!-- a note
for maintainers -->

[![CI](https://example.com/badge.svg)](https://example.com/ci) ![shot](./shot.png)

Press <kbd>Ctrl</kbd> and write to <me@example.com> or see <https://example.com/a>.

Editing is a plain \`<textarea>\` over the lines, &amp; it is &lt;fast&gt;.

## Install

\`\`\`html
<a href="https://example.com">
  # not a heading
</a>
\`\`\`
`;

describe('cleanMarkdown', () => {
  const clean = cleanMarkdown(README);

  it('turns an HTML heading into a Markdown heading', () => {
    expect(clean.startsWith('# layerscope\n')).toBe(true);
  });

  it('keeps the text of an HTML block and takes its indent away', () => {
    expect(clean).toContain('\nA linter for Nuxt layers.\nAuto-imports included.\n');
  });

  it('turns an HTML link into a Markdown link', () => {
    expect(clean).toContain('[Read the docs](https://example.com/docs)');
  });

  it('keeps only the text of a link to a file of the repository', () => {
    expect(clean).toContain('MIT license');
    expect(clean).not.toContain('./LICENSE');
  });

  it('removes images, badges and comments', () => {
    expect(clean).not.toContain('img.shields.io');
    expect(clean).not.toContain('badge.svg');
    expect(clean).not.toContain('shot.png');
    expect(clean).not.toContain('logo.svg');
    expect(clean).not.toContain('for maintainers');
  });

  it('keeps the text of an inline tag and the address of an autolink', () => {
    expect(clean).toContain('Press Ctrl and write to me@example.com or see https://example.com/a.');
  });

  it('leaves inline code as it is and decodes entities outside it', () => {
    expect(clean).toContain('a plain `<textarea>` over the lines, & it is <fast>.');
  });

  it('leaves a fenced code block as it is', () => {
    expect(clean).toContain(
      '```html\n<a href="https://example.com">\n  # not a heading\n</a>\n```',
    );
  });

  it('leaves no empty runs of lines', () => {
    expect(clean).not.toMatch(/\n{3,}/);
  });

  it('removes a tag that spans several lines', () => {
    expect(cleanMarkdown('Before\n\n<video\n  src="a.mp4"\n  controls\n></video>\n\nAfter')).toBe(
      'Before\n\nAfter',
    );
  });

  it('keeps the indent of a list item that holds an inline tag', () => {
    expect(cleanMarkdown('- one\n  - press <kbd>Enter</kbd>')).toBe('- one\n  - press Enter');
  });

  it('reads Windows line ends', () => {
    expect(cleanMarkdown('One.\r\n\r\n<b>Two.</b>\r\n')).toBe('One.\n\nTwo.');
  });

  it('treats a fence that never closes as code to the end', () => {
    expect(cleanMarkdown('Text <b>bold</b>\n\n~~~\n<b>code</b>')).toBe(
      'Text bold\n\n~~~\n<b>code</b>',
    );
  });

  it('closes a fence only with a marker of the same kind and length', () => {
    const text = '````md\n```js\n<b>still code</b>\n```\n````\n<b>prose</b>';
    expect(cleanMarkdown(text)).toBe('````md\n```js\n<b>still code</b>\n```\n````\nprose');
  });
});

describe('shiftHeadings', () => {
  it('moves each heading down', () => {
    expect(shiftHeadings('# One\n\ntext\n\n## Two', 2)).toBe('### One\n\ntext\n\n#### Two');
  });

  it('stops at the sixth level', () => {
    expect(shiftHeadings('##### Five', 3)).toBe('###### Five');
  });

  it('does not touch a comment in a code block or a tag in a sentence', () => {
    const text = '```sh\n# install\n```\n\nSee #123.';
    expect(shiftHeadings(text, 2)).toBe(text);
  });
});

describe('dropTitle', () => {
  it('removes the title at the start', () => {
    expect(dropTitle('# Cue\n\nFallback readme.')).toBe('Fallback readme.');
  });

  it('keeps a text that starts with something else', () => {
    expect(dropTitle('Intro.\n\n# Later')).toBe('Intro.\n\n# Later');
    expect(dropTitle('## Section\n\nText.')).toBe('## Section\n\nText.');
  });
});

describe('markdownToText', () => {
  it('returns the words on one line with no marks', () => {
    const text = [
      '# Title',
      '',
      '> A **bold** quote with `code` and a [link](https://example.com).',
      '',
      '| Command | Function |',
      '| ------- | :------: |',
      '| mcp | Serve the report |',
      '',
      '```sh',
      'npx tool --flag',
      '```',
    ].join('\n');
    expect(markdownToText(text)).toBe(
      'Title A bold quote with code and a link. Command Function mcp Serve the report npx tool --flag',
    );
  });
});
