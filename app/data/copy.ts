/**
 * The words of the public site, in one place.
 * Facts come from `content/`. This file holds only how the site says them.
 */
export const COPY = {
  skipLink: 'Skip to content',
  home: {
    title: 'Hamed Niroomand · Senior frontend engineer · Vue, Nuxt, TypeScript',
    description:
      'Senior frontend engineer, 7+ years of Vue, Nuxt and TypeScript. Lighthouse 36 to 97 on a live product. Builds agent tooling. The brief takes 30 seconds.',
  },
  brief: {
    eyebrow: 'Senior frontend engineer · Vue, Nuxt, TypeScript',
    measuredLead: 'Your browser painted this in',
    measuredTail: 'I make that number small for a living.',
    measuredNoJs: 'This page paints without JavaScript. I make pages fast for a living.',
    ctaPrimary: 'Download résumé (PDF)',
    ctaSecondary: 'Send a message',
    budgetLine: 'a screener can stop here. Everything below is evidence.',
    rulerLabel: 'This page load, measured in your browser',
  },
  depth: {
    legend: 'Reading depth',
    caption: 'Attention budget. You decide how much of it I get.',
    options: [
      { id: 'q', label: '30 s', flag: '-q', hint: 'The brief. Role, stack, last roles, contact.' },
      {
        id: 'd',
        label: '3 min',
        flag: 'default',
        hint: 'Adds the proof, the timeline, and the agent work.',
      },
      { id: 'v', label: 'All', flag: '-v', hint: 'Every highlight, every tool, every receipt.' },
    ],
    briefNotice: 'You are reading the 30-second brief.',
    briefMore: 'Read the 3-minute version',
  },
  proof: {
    title: '36 to 97, on a live product',
    intro:
      'MCAT Books at Jack Westin. I moved it from Nuxt 2 to Nuxt 4 and reworked data fetching, code splitting, and image loading for server rendering. Both apps stayed live side by side. No downtime.',
    race: {
      title: 'Same page, before and after',
      before: 'Before · Nuxt 2',
      after: 'After · Nuxt 4',
      play: 'Run the race',
      skip: 'Skip to the result',
      replay: 'Run it again',
      caption:
        'A timing illustration drawn from the measured Lighthouse values. It is not a recording of the page.',
    },
    live: {
      title: 'This page, measured in your browser just now',
      note: 'Your device, your network, your numbers. A slow connection makes me look worse. Fair.',
      unavailable:
        'Your browser does not report these timings. The page loaded anyway, without a receipt.',
    },
  },
  work: {
    title: 'Every job is a span',
    intro:
      'Each bar is a job, drawn to scale from its start and end dates. Open one to see what I built. Filter by kind of work.',
    lanes: { main: 'Full-time', parallel: 'In parallel', degree: 'Degree' },
    lenses: { all: 'All', build: 'Build', lead: 'Lead', product: 'Product', ai: 'AI' },
    more: 'more',
  },
  tools: {
    title: 'Ten tools, three client builds',
    intro:
      'Ten open-source tools, each with the mistake or chore it removes, and three client builds. Private source is marked as private.',
    clientTitle: 'Client work',
    ossTitle: 'Open source',
    all: 'All {n} projects',
  },
  agents: {
    title: 'Agents, with a human at the gate',
    intro:
      'I build tooling for coding agents, and I built an AI tutor inside a real product. Four receipts below. Then step through Cue’s pipeline: the agent proposes, you approve, twice.',
    pieces: [
      {
        title: 'Cue',
        to: '/projects/cue',
        body: 'A CLI that drives headless coding agents through a GitHub-issue label pipeline. A human approves before code is written and before merge.',
      },
      {
        title: 'Action Wire',
        to: '/projects/action-wire',
        body: 'A text assistant widget that finds the WebMCP tools a page already registered and runs them. Model keys stay on the server.',
      },
      {
        title: 'Private MCP server · Thales MFI',
        to: '/#exp-thales',
        body: 'Internal data and operations exposed as tools for AI coding agents, so the CTO could prototype against production systems.',
      },
      {
        title: 'AI chat tutor · Jack Westin',
        to: '/projects/jack-westin',
        body: 'Answers stream token by token into the Nuxt UI, with server-side chat history and KaTeX for the formulas.',
      },
    ],
    pipeline: {
      title: 'A Cue run, as a trace',
      stages: [
        { id: 'ready', label: 'Issue labeled agent:ready', actor: 'human', ms: 400 },
        { id: 'plan', label: 'Agent posts a plan as an issue comment', actor: 'agent', ms: 1500 },
        { id: 'gate-plan', label: 'Human gate 1 · plan review', actor: 'gate', ms: 0 },
        {
          id: 'implement',
          label: 'Agent implements in an isolated git worktree',
          actor: 'agent',
          ms: 2600,
        },
        {
          id: 'checks',
          label: 'Checks and review · real test and lint commands',
          actor: 'agent',
          ms: 1300,
        },
        { id: 'gate-merge', label: 'Human gate 2 · before merge', actor: 'gate', ms: 0 },
        { id: 'pr', label: 'Pull request · issue labeled agent:done', actor: 'human', ms: 500 },
      ],
      start: 'Start a run',
      approvePlan: 'Approve plan',
      approveMerge: 'Approve for merge',
      restart: 'Run it again',
      idle: 'An issue is waiting. Start the run and watch where it stops.',
      waiting: 'Paused at a human gate. Nothing runs until you approve.',
      running: 'The agent is working.',
      finished:
        'Done. The issue is labeled agent:done and links to its pull request. Two approvals, both yours.',
      caption: 'An illustration of the pipeline. Durations are not to scale.',
    },
    site: {
      title: 'This site speaks agent',
      intro:
        'One registry, three transports. An agent can ask about my work without scraping a single div. Every tool is read-only; the worst a prompt can do is learn my stack.',
      webmcpOn: 'WebMCP detected. {n} tools registered on this page.',
      webmcpOff: 'No WebMCP in this browser. The same tools answer at /mcp.',
      rows: {
        mcp: 'Read-only MCP server. Point an agent at it and ask about my work.',
        webmcp: 'The page registers the same tools in browsers that support WebMCP.',
        llms: 'A plain-text index of this site, written for language models.',
        text: 'The résumé as text. Fits in a terminal and in a prompt.',
        json: 'The same résumé as JSON, for anything that prefers structure.',
      },
    },
    console: {
      title: 'Tool console',
      hint: 'Call the tools an agent would call. All read-only.',
      run: 'Call',
      idle: 'Pick a tool. The request goes to this site’s own MCP endpoint.',
      failed: 'The call failed. The endpoint answers at /mcp when the site is online.',
    },
    principle:
      'This site was built with coding agents: small units, strict types, hundreds of tests, and a human who reviewed every decision.',
  },
  skills: {
    title: 'Can I use…?',
    intro:
      'A compatibility table for one engineer. Type a technology; the answer names where I used it. No record means no.',
    searchLabel: 'Search skills',
    placeholder: 'Try Nuxt, Stripe, or MCP',
    empty: 'Nothing typed yet. {count} skills on file.',
    used: 'Yes.',
    usedAt: 'used at',
    listed: 'is in my toolkit. No linked receipt yet.',
    unknown: 'No record of {query} in my work.',
    closest: 'Closest:',
    tableTitle: 'The whole table',
    place: 'place',
    places: 'places',
  },
  principles: {
    title: 'Four clauses I work by',
    items: [
      {
        title: 'Treat the product as mine',
        body: 'I want to know why a feature matters to the business and what happens after it ships. As if my name were on the door.',
      },
      {
        title: 'Read the PRD twice',
        body: 'Once to understand it, once to find what it forgot to say. Then I break it into phases a team can ship.',
      },
      {
        title: 'Agree on the contract first',
        body: 'The best API contract is the one agreed on before either side writes a line. The second best does not exist.',
      },
      {
        title: 'Build it once, test it hard',
        body: 'A design system with 95% coverage is cheaper than the same components written four times. I have the receipts.',
      },
    ],
  },
  contact: {
    title: 'Start the next span',
    intro:
      'Plain version: write to me. Hiring, a project, or a question about one of my tools. Form, email, and LinkedIn all work.',
    overlapTitle: 'Working hours',
    overlapMine: 'My working day in Yerevan (UTC+4)',
    overlapYours: 'The same hours on your clock',
    overlapSame: 'We share a time zone. Any hour of my working day is yours too.',
    labels: { name: 'Name', email: 'Email', message: 'Message' },
    button: 'Send message',
    sending: 'Sending…',
    success: 'Thanks. Message sent, exit code 0. I will reply by email.',
    spamFailed: 'The spam check failed. Email me at {email} instead.',
  },
  footer: {
    tagline: 'Every claim on this site has a receipt.',
    ledgerLead: 'This page cost',
    ledgerTail: 'over the wire. I counted so you do not have to.',
    ledgerNoJs: 'No JavaScript, so nothing was measured. The page loaded anyway.',
    formats: 'Same résumé, other formats',
  },
  projects: {
    title: 'Projects · Hamed Niroomand',
    description:
      'Ten open-source tools and three client builds by Hamed Niroomand: CLIs, a Nuxt module, libraries, web apps, and case studies.',
    h1: 'All {n} projects',
    intro:
      'Ten open-source tools and three client builds. Each page says what it does, how it is built, and where its limits are.',
    prevents: 'What it removes',
    spec: { kind: 'Kind', source: 'Source', client: 'Client', stack: 'Built with', file: 'File' },
    previous: 'Previous',
    next: 'Next',
    index: 'All projects',
  },
  cv: {
    title: 'Résumé · Hamed Niroomand',
    description:
      'Résumé of Hamed Niroomand, senior frontend engineer: 7+ years of Vue, Nuxt and TypeScript. In HTML, PDF, JSON, Markdown, and plain text.',
    intro: 'One résumé, six formats, one content source. They cannot disagree.',
    print: 'Print this page',
    printHint:
      'Print follows the reading depth in the header: 30 s is the short résumé, All is every detail.',
    concurrent: 'concurrent with {company}',
    sections: {
      summary: 'Summary',
      experience: 'Experience',
      projects: 'Open source',
      skills: 'Skills',
      education: 'Education',
      languages: 'Languages',
    },
    stack: 'Stack',
    colophon:
      'Generated from the same content files as {host}. Also as PDF, JSON, Markdown and plain text.',
  },
  tty: {
    description: 'The résumé as a shell. Type help. Yes, sudo cat .secrets works.',
    back: 'Back to the site',
  },
  colophon: {
    title: 'Colophon · Hamed Niroomand',
    description:
      'How niroomand.dev is built: the stack, the single content source, the measurements, and how coding agents and review fit together.',
    h1: 'How this site is built',
    intro:
      'A receipt for the site itself: what it runs on, where each sentence comes from, what a page costs, and who reviewed it.',
    factsTitle: 'This build',
    facts: {
      built: 'Built',
      content: 'Content',
      tools: 'Agent tools',
      formats: 'Résumé formats',
      type: 'Type',
      motion: 'Motion',
    },
    type: 'Bricolage Grotesque, Geist, Martian Mono',
    motion: 'CSS scroll timelines and view transitions. No animation library.',
    sections: [
      {
        title: 'Stack',
        body: 'Nuxt, Vue 3, and TypeScript on Bun. Zod validates the content. Vitest and Playwright test it.',
      },
      {
        title: 'One content source',
        body: 'Markdown and JSON files in one folder feed the pages, the résumé formats, the terminal, and the agent tools.',
      },
      {
        title: 'Measured, not claimed',
        body: 'The footer of every page prints what that page cost over the wire, and the home page shows its own load as a trace. Both numbers come from your browser.',
      },
      {
        title: 'Agents and review',
        body: 'Built with AI coding agents: small units, strict types, hundreds of tests, and a human who reviewed every decision. Read the source anyway.',
      },
      {
        title: 'Accessibility',
        body: 'Semantic HTML, every control reachable by keyboard, and the content readable with JavaScript off. Motion stops on request. Color is never the only signal.',
      },
      {
        title: 'Receipts',
        body: 'Press i. Each block shows its content file and the terminal command that prints the same thing.',
      },
      {
        title: 'Workbench',
        body: 'My editor settings and extensions, as files you can copy.',
      },
    ],
  },
  dotfiles: {
    h1: 'Workbench',
    intro:
      'My VS Code settings and the extensions I keep installed. Copy a file, or reinstall the whole list with one command.',
  },
  error: {
    missing: {
      eyebrow: 'exit code 404',
      title: 'Nothing at this address',
      body: 'The link is old, or I never wrote the page. The home page starts with a 30-second brief.',
      action: 'Back to home',
    },
    failed: {
      eyebrow: 'exit code 500',
      title: 'That one is on me',
      body: 'Something broke on my side, not yours. Try again in a moment, or go back home.',
      action: 'Back to home',
    },
  },
  inspect: {
    toggle: 'Inspect',
    hint: 'Press i to see each block’s content file and the command that prints it.',
    on: 'Inspect mode on. Blocks show their source file and command.',
    off: 'Inspect mode off.',
    run: 'Run in terminal',
    source: 'View source',
    copy: 'Copy command',
  },
  terminal: {
    launcher: 'Open terminal',
    tooltip: 'The résumé as a shell. Type help.',
  },
  feedback: {
    copied: 'copied · {n} B',
    failed: 'copy failed · exit 1 · select the text instead',
  },
} as const;

/** Puts values into a line of copy: `fill('copied · {n} B', { n: 24 })`. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
