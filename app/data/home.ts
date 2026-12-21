/**
 * The curated parts of the home page. The facts are in `content/`: these lists choose
 * which of them a reader sees first, and in which words.
 */

export interface BriefRow {
  label: string;
  lines: string[];
  /** The content file that holds the fact. */
  src: string;
  /** The terminal command that prints the same fact. */
  cmd: string;
}

export const BRIEF_ROWS: BriefRow[] = [
  {
    label: 'Role',
    lines: ['Senior frontend engineer · 7+ years'],
    src: 'content/profile.json',
    cmd: 'bat ~/about.md',
  },
  {
    label: 'Stack',
    lines: ['Vue, Nuxt, TypeScript'],
    src: 'content/skills.json',
    cmd: 'skills',
  },
  {
    label: 'Last roles',
    lines: [
      'Frontend Team Lead, Jack Westin (US) · 2022–2026 · team of five',
      'Technical Consultant & Software Engineer, Thales MFI (Germany) · 2024–2026 · part-time',
    ],
    src: 'content/experience/jack-westin/index.md',
    cmd: 'ls experience',
  },
  {
    label: 'Proof',
    lines: ['Speed score 36 → 97 on a live product (Lighthouse)'],
    src: 'content/experience/jack-westin/highlights/nuxt-migration.md',
    cmd: 'bat ~/experience/jack-westin/highlights/nuxt-migration.md',
  },
  {
    label: 'AI',
    lines: ['Builds tooling for coding agents · built an AI chat tutor'],
    src: 'content/projects/cue.md',
    cmd: 'bat ~/projects/cue/README.md',
  },
  {
    label: 'Base',
    lines: ['Yerevan, Armenia · UTC+4 · remote, with US and EU teams since 2021'],
    src: 'content/profile.json',
    cmd: 'whoami',
  },
  {
    label: 'Languages',
    lines: ['English (professional) · Persian (native)'],
    src: 'content/profile.json',
    cmd: 'whoami',
  },
];

export interface ProofMetric {
  id: string;
  label: string;
  gloss: string;
  before: number;
  after: number;
  /** The unit after the number. A score has none. */
  unit: '' | ' s' | ' ms';
  /** The end of the scale. A score runs to 100, and a time runs to its old value. */
  max: number;
  /** A score is better when it is higher. A time is better when it is lower. */
  higherIsBetter: boolean;
}

/** Lighthouse, MCAT Books at Jack Westin, before and after the Nuxt 2 to Nuxt 4 migration. */
export const PROOF_METRICS: ProofMetric[] = [
  {
    id: 'performance',
    label: 'Performance score',
    gloss: 'Lighthouse’s overall speed grade, out of 100.',
    before: 36,
    after: 97,
    unit: '',
    max: 100,
    higherIsBetter: true,
  },
  {
    id: 'lcp',
    label: 'Largest Contentful Paint',
    gloss: 'Time until the main content is on screen.',
    before: 8.5,
    after: 1.0,
    unit: ' s',
    max: 8.5,
    higherIsBetter: false,
  },
  {
    id: 'tbt',
    label: 'Total Blocking Time',
    gloss: 'Time the page is too busy to respond.',
    before: 1570,
    after: 30,
    unit: ' ms',
    max: 1570,
    higherIsBetter: false,
  },
  {
    id: 'accessibility',
    label: 'Accessibility',
    gloss: 'How well the page works with assistive technology.',
    before: 91,
    after: 100,
    unit: '',
    max: 100,
    higherIsBetter: true,
  },
];

/** The race replays the old and the new Largest Contentful Paint in real time. */
export const RACE = { beforeMs: 8500, afterMs: 1000 } as const;

export const PROOF_SOURCE = {
  src: 'content/experience/jack-westin/highlights/nuxt-migration.md',
  cmd: 'bat ~/experience/jack-westin/highlights/nuxt-migration.md',
} as const;

export const WORK_OVERLAP_CAPTION =
  'The overlaps are real. Thales MFI ran alongside Jack Westin, 2024-01 to 2026-04; FARO Creaform alongside Joorchin, 2021-08 to 2022-01. The degree ran under all of it until 2022-06.';
