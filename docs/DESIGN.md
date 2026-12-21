# Design system: niroomand.dev

The site is a trace of its owner. A trace is the chart a performance tool draws: every piece
of work is a span on one time axis, and each span has a length you can check. Jobs are spans.
A migration is two spans, before and after. The page load of the site is a span too, and the
site measures it in the browser of the visitor and prints the number.

Three ideas carry the identity:

- **Measure, then say.** A claim has a number beside it, and the number has a source.
- **The reader has a budget.** The page comes in three depths: 30 seconds, 3 minutes, all.
- **Every block has a receipt.** Inspect mode shows the content file a block is rendered from
  and the terminal command that prints the same data.

The site uses native CSS and the view transitions of the browser. It has no animation library
and no component library.

## Foundation

`app/assets/css/tokens.css` owns type, spacing, radii, layers and motion.
`app/assets/css/themes.css` owns the palettes. `app/assets/css/base.css` owns elements and the
shared classes (`.wrap`, `.btn`, `.label`, `.filter-chip`). `app/assets/css/site.css` owns the
shell, page transitions and print. A component owns its own layout in a scoped style block.

| Role               | Token                  |
| ------------------ | ---------------------- |
| Page surface       | `--surface-page`       |
| Raised surface     | `--surface-raised`     |
| Hover surface      | `--surface-hover`      |
| Primary text       | `--text-primary`       |
| Secondary text     | `--text-muted`         |
| Quiet border       | `--border-subtle`      |
| Interactive border | `--border-interactive` |
| Focus indicator    | `--focus-ring`         |

## Color: hot and cold

Each palette has two data colors. `--hot` marks slow, before and waiting. `--cold` marks fast,
after and done. They keep these meanings everywhere: the bars of the proof, the stages of the
pipeline, the two spans of the brand mark.

The accent is not a third color. It is a temperature. `--heat` goes from 1 to 0, and `--accent`
mixes the two data colors by that value:

```css
--accent: color-mix(in oklch increasing hue, var(--hot) calc(var(--heat) * 100%), var(--cold));
```

The home page cools from the first section to the last, so the section numbers, the focus ring
and the buttons move from hot to cold as the visitor reads. A custom property resolves where it
is declared. A block that sets its own `--heat` must carry the `data-heat` attribute, or it
keeps the accent of its parent.

Color is never the only signal. A hot bar is also the longer bar and has its value as text.

## Themes

System, Dark and Light are the primary choices. Without a saved choice the site follows the
device. An inline script applies a saved theme before the first paint.

| Theme   | Page      | Text      | Hot       | Cold      |
| ------- | --------- | --------- | --------- | --------- |
| Dark    | `#0b0c0e` | `#eef0f2` | `#ff5a36` | `#7de3ff` |
| Light   | `#f6f5f1` | `#111317` | `#bf3009` | `#00637d` |
| Gruvbox | `#282828` | `#ebdbb2` | `#fe8019` | `#8ec07c` |
| Dracula | `#282a36` | `#f8f8f2` | `#ffb86c` | `#8be9fd` |
| CRT     | `#0a0f0a` | `#9dff9d` | `#ffb36b` | `#d8ffd8` |

Gruvbox, Dracula and CRT are extras. CRT has a scanline layer with its own saved checkbox. The
scanlines are static, and reduced motion removes them.

## Typography

| Face                | Use                                              |
| ------------------- | ------------------------------------------------ |
| Bricolage Grotesque | Display: the name, headings, project titles      |
| Geist               | Reading text                                     |
| Martian Mono        | Labels, values, paths, commands, code, the ruler |

All three are variable fonts, self-hosted and preloaded. Display type is narrow (`font-stretch:
75%`) and heavy, with tight tracking. Mono labels are uppercase with wide tracking and name
what a value is. Numbers in mono use tabular figures, so a value that changes does not move its
neighbors.

The name in the brief is one line as wide as the page on a wide screen, and two lines on a
phone. Each letter sits in a box with the width of its heaviest form. The weight of a letter
follows the pointer, and no other letter moves. The name keeps its display cut at every size
(`opsz 96`), so its width stays in proportion to the font size and it fits every screen.

Reading text is 15–16px. Lines stay near 45–65 characters. Headings balance, paragraphs wrap
with `text-wrap: pretty`.

## Layout

The content width is 1240px with fluid gutters. Sections are separated by a ruler line with
ticks, a section number and the reading time of the section. Radii are small (2–4px on
controls, 8px on panels): the site looks like an instrument, not like a card deck.

The header is sticky. It holds the mark, the navigation, the depth switch on the pages that
have reading tiers, the inspect toggle, the theme picker and the terminal button. Under it a
ruler shows how far the visitor has read, as time. On a phone the header has two rows and the
theme picker is an icon.

## Pages

| Address            | Content                                                                               |
| ------------------ | ------------------------------------------------------------------------------------- |
| `/`                | The brief, then the evidence: proof, work, tools, agents, skills, principles, contact |
| `/projects`        | All projects, with a filter by kind                                                   |
| `/projects/<slug>` | One project: what it removes, a spec sheet, the story, screenshots                    |
| `/cv`              | The résumé as a document. It prints. Not indexed                                      |
| `/tty`             | The résumé as a shell beside a panel. Not indexed                                     |
| `/dotfiles`        | The workbench: editor settings and extensions                                         |
| `/colophon`        | How the site is built                                                                 |

### The home page

1. **Brief.** Name, the measured paint time of this page, the résumé download, the other
   formats, a trace of this page load, and a sheet of seven facts. A screener can stop here.
2. **Proof.** One migration, before and after: a race of the two page loads, four Lighthouse
   values as ranges, and the web vitals of this page measured in the browser.
3. **Work.** Every job as a span on a timeline, then each job with its roles and highlights.
   A highlight is one line that opens to its full text. Chips filter by kind of work.
4. **Tools.** Ten open source projects in a registry, each with the mistake it prevents, and
   three client builds as cards.
5. **Agents.** The agent work, a step-through of the Cue pipeline with its two human gates,
   the machine-readable addresses of the site, and a console that calls the MCP tools.
6. **Skills.** A search that answers where a technology was used, and the whole table.
7. **Principles.** Four working rules.
8. **Contact.** Every route as text, the hours two time zones share, and a form.

### Reading depth

`30 s · 3 min · All` sets `data-depth` on the root element to `q`, `d` or `v`. A block carries
`data-tier="d"` or `data-tier="v"` and shows from that depth up. `data-only="q"` shows at the
short depth only. An inline script reads the saved depth, or `?depth=`, before the first paint.
Without JavaScript the same radio buttons work through `:has()`.

The résumé page uses the same tiers, and print follows them: the short depth prints one page,
the default prints two, and the full depth prints three.

### Receipts

A block names its source with `data-src` and, when a command prints the same data, `data-cmd`.
The `i` key or the header button turns inspect mode on. Pointing at a block shows both. A click
pins the block instead of following a link. The panel can run the command in the terminal.

## Components and states

- Buttons have hover, press, focus and disabled states. A disabled action cannot run.
- A filter chip is a button with `aria-pressed`. A filter that reorders a grid uses a view
  transition, so the cards move to their new places.
- The theme picker is a `details` element: it opens without JavaScript, shows the selected
  choice, closes on an outside click and returns focus.
- The terminal window keeps its session across minimize, restore and page changes. A command
  that reads content opens the page that shows it, and the window steps aside. A command that
  only looks around (`ls`, `cd`, `tree`) never leaves the open page.
- Form errors use an associated message and `aria-invalid`. Copy feedback uses a live region.
- On a touch screen, buttons and header controls are at least 44px tall, filters 40px, and
  the dense chips of the skills table and the tool console 36px. No page scrolls sideways.

## Motion

| Motion                      | Duration |
| --------------------------- | -------- |
| Hover and press feedback    | 140ms    |
| State changes               | 200ms    |
| Page and shared transitions | 380ms    |
| Theme reveal                | 420ms    |
| Entrances and grid moves    | 520ms    |
| The name paints, per letter | 720ms    |

Motion shows data or confirms an action. The page load is the one orchestrated moment: the
name gets its weight from left to right, like a page that paints, and the brand mark draws its
two spans.

Scroll-driven effects use CSS scroll and view timelines. The reading ruler follows the scroll
position. The footer bars grow as the footer enters the screen.

Rules:

- Text is never hidden while it waits for a reveal. The first state of a scroll effect still
  shows the data.
- A project card and its page share one element through a view transition. The header and the
  terminal stay in place between pages.
- Reduced motion sets the duration tokens to zero and removes keyframe animations and view
  transitions. Only the reading ruler still follows the scroll position.
- A browser without scroll timelines or view transitions shows the final state.

## Print

`/cv` is the print document. Print hides the header, the footer, the terminal and the toolbar,
sets dark ink on white at every theme, and uses A4 with 13–14mm margins. `bun run pdf` prints
this page from the built site to the PDF that the site offers for download, so the PDF cannot
differ from the page.

## Link cards and icons

`bun run og` draws the link preview cards: the tick grid, the heading in the display face, the
second line in the cold color, and the two spans of the mark. `bun run icons` draws the icons
from `public/favicon.svg`. The mark is two bars on one axis: the long hot bar is before, the
short cold bar is after.
