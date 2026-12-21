# niroomand.dev

Hamed Niroomand’s personal website and résumé. The site is built as a trace: every job is a span
on a time axis, every claim has a number, and the page measures its own load in your browser.
A recruiter gets a 30-second brief and a résumé that prints. An engineer gets the evidence, the
projects, a terminal and the source of every block.

Live site: <https://niroomand.dev>

## Explore

- `/` — the brief, then the evidence: measured results, work history, projects, agent work,
  skills, principles and a contact form.
- `/projects` and `/projects/<name>` — ten open source projects and three client builds. Each
  page says what the project removes, how it is built and where its source is.
- `/cv` — the résumé as a document. It prints, and it is marked `noindex`.
- `/tty` — the résumé as a shell beside a panel. Also `noindex`.
- `/dotfiles` — the workbench: editor settings and extensions, with Copy, Share and gist links.
- `/colophon` — how the site is built.

Three things are different from other personal sites:

- **Reading depth.** `30 s · 3 min · All` in the header decides how much the page shows. The
  choice is saved, `?depth=q` shares it, and it works without JavaScript. Printing `/cv`
  follows it: one page, two pages or three.
- **Receipts.** Press `i`. Each block shows the content file it is rendered from and the
  terminal command that prints the same data.
- **One résumé, six formats.** HTML (`/cv`), PDF, JSON (`/api/cv`), Markdown (`/llms-full.txt`),
  plain text (`/cv.txt`) and a terminal (`/tty`). All six come from the same content files.

## For agents

The site answers a program as well as a person:

- `/llms.txt` and `/llms-full.txt` describe the site and hold the full résumé as Markdown.
- `/mcp` is a read-only MCP server (JSON-RPC over HTTP) with eight tools, such as
  `get_profile`, `list_experience` and `search_resume`.
- The same tools register through WebMCP in browsers that support it.
- The agents section of the home page has a console that calls these tools.

One registry in `shared/agents/tools.ts` defines the tools for all three transports.

## The terminal

The terminal loads only when opened. Try `ls experience`, `skills`, `bat about.md`, or `menu`
for the guided mode. Use Ctrl+backtick to toggle it, or Escape to close it. The window
minimizes and maximizes from its own controls, and the shell session survives both. Five color
themes are available from the header and from `theme` in the terminal.

The terminal on the public pages and the one on `/tty` share one file tree and one set of
commands. A command that reads content opens the page or the section that shows it. A command
that only looks around (`ls`, `cd`, `tree`) never leaves the open page.

## Content and presentation

All content lives in `content/`: the profile, the experience entries with their highlights, the
projects, the skills and the dotfiles. A project with `client` is client work and names its
experience entry; `live` lists its public products. Every other project needs a public
repository. The short lines that the public pages add to a project live in
`shared/public-site.ts`, and the interface copy lives in `app/data/copy.ts`.

The design system is described in [`docs/DESIGN.md`](docs/DESIGN.md).

## Technical notes

These are the decisions in this repository that I think are worth your attention.

**One content source.** All resume data lives in Markdown and JSON files. A local Nuxt module reads
the files at build time and validates them with Zod schemas. Invalid content stops the build and
reports the file path. The terminal, the panel, the JSON API and the SEO tags all read the same typed
data.

**Dotfiles from gists.** Each config file is one entry in `content/dotfiles/*.md` with a mount path
and an optional gist id. The build fetches the gist. When the fetch fails, the build uses the
committed body, so a build never depends on GitHub. [rangi](https://github.com/pi0/rangi) highlights
each file at build time into HTML with classes. One stylesheet maps those classes onto the theme
tokens, so the five themes recolor the code without a client-side highlighter.

**A framework-free shell.** The terminal core is plain TypeScript: a tokenizer, a parser for pipes and
`sudo`, an executor and a command registry. It does not import Vue. Because of this, all of it runs
under Vitest in Node without a browser. Each command is one file. The registry finds new commands
automatically.

**Fast first paint.** The home page, the project pages, the dotfile pages, the colophon and the
terminal résumé are prerendered to static HTML at build time. A visitor without JavaScript, and
a search engine, sees the whole page. The terminal is client-only and loads on request. A small
inline script restores the saved theme, the reading depth, the split position and the panel
state before the first frame, so hydration never moves the layout.

**Measured in the open.** The home page shows its own load as a trace and its web vitals as
they arrive, and the footer of every page prints what that page cost over the wire. The numbers
come from the browser of the visitor, through `PerformanceObserver` and the `web-vitals`
package.

**Native motion.** Scroll effects use CSS scroll and view timelines. Page changes, the theme
change and the project filters use view transitions. There is no animation library. Reduced
motion turns the timed animations off, and no text waits for a reveal.

**A contact form that resists bots.** The form has three layers: a honeypot field, a rate limit of ten
messages per hour per IP, and a Cloudflare Turnstile check. The server verifies the Turnstile token
and fails closed: a network error counts as "not verified". The form validates with the same Zod
schema as the API and shows one error message under each invalid field.

**Accessible by default.** The terminal output is a live region. The divider between the terminal and
the panel is a keyboard-operable separator. Every modal and menu has a role, a name and focus
management. Browser tests check the keyboard paths.

**Quality gates in CI.** Every push runs `vp check` (Oxfmt, Oxlint and type-aware lint), type check, unit
tests with coverage, a production build and the browser tests. Coverage thresholds are 90 percent for lines, branches, functions and
statements. There are more than 700 unit tests and more than 150 browser tests, and the browser
tests run on a desktop and on a phone profile. Commits follow the
Conventional Commits format and a commitlint hook rejects other formats. A pre-commit hook runs
`vp check --fix` on staged files.

## Stack

| Layer      | Choice                                    |
| ---------- | ----------------------------------------- |
| Framework  | Nuxt 5 (nightly) on Vue 3, Nitro 3 server |
| Runtime    | Bun                                       |
| Language   | TypeScript, strict mode                   |
| Validation | Zod                                       |
| Tests      | Vitest (unit), Playwright (browser)       |
| Tooling    | Vite+ (`vp`): Oxlint, Oxfmt, hooks        |
| CI         | GitHub Actions                            |

I chose the Nuxt 5 nightly on purpose. It let me work with the new Nitro 3 and h3 v2 APIs early and
find the differences from the stable release.

## Run the site locally

You need [Bun](https://bun.sh) 1.4 or later.

1. Install the dependencies:

   ```bash
   vp install
   ```

2. Start the development server:

   ```bash
   vp run dev
   ```

3. Open <http://localhost:3000>.

To run the tests:

```bash
bun run test        # unit tests
bun run build       # production build, required once before the browser tests
bunx playwright install chromium
vp run test:e2e     # builds the e2e app, then runs browser tests
```

To rebuild the generated files:

```bash
bun run build       # the PDF script prints the built site
bun run pdf         # prints /cv to the PDF that the site offers for download
bun run og          # draws the link preview cards
bun run icons       # draws the icons from public/favicon.svg
```

The contact form works without configuration. It logs messages to the server console. Copy
`.env.example` to `.env` to connect it to Discord and to turn on the Turnstile check.

## License

MIT
