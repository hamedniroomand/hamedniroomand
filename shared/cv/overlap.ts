/**
 * Two working days on one clock. The page cannot know when a visitor works, so both
 * days are the plain office day, and the text on the page says so.
 */
export const WORKDAY = { start: 9, end: 18 } as const;

const SLOT_MINUTES = 30;
const SLOTS_PER_DAY = (24 * 60) / SLOT_MINUTES;

export interface OverlapCell {
  /** True when the half hour is inside my working day. */
  mine: boolean;
  /** True when the half hour is inside the working day of the visitor. */
  yours: boolean;
}

export interface WorkOverlap {
  /** The day of the visitor in half hours, from 00:00 on the clock of the visitor. */
  cells: OverlapCell[];
  /** The shared time in hours. */
  hours: number;
  /** The shared time on the clock of the visitor, for example `09:00–13:00`. */
  ranges: string[];
  /** How many hours my clock is ahead of the clock of the visitor. Negative when it is behind. */
  ahead: number;
}

function inWorkday(slot: number): boolean {
  const wrapped = ((slot % SLOTS_PER_DAY) + SLOTS_PER_DAY) % SLOTS_PER_DAY;
  return (
    wrapped >= (WORKDAY.start * 60) / SLOT_MINUTES && wrapped < (WORKDAY.end * 60) / SLOT_MINUTES
  );
}

function clock(slot: number): string {
  const minutes = slot * SLOT_MINUTES;
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

/** The runs of half hours that both days share, as clock ranges. */
function sharedRanges(cells: readonly OverlapCell[]): string[] {
  const ranges: string[] = [];
  let start = -1;
  for (let slot = 0; slot <= cells.length; slot++) {
    const shared = Boolean(cells[slot]?.mine && cells[slot]?.yours);
    if (shared && start < 0) start = slot;
    if (!shared && start >= 0) {
      ranges.push(`${clock(start)}–${clock(slot)}`);
      start = -1;
    }
  }
  return ranges;
}

/**
 * Puts my working day on the clock of a visitor.
 * An offset is the number of minutes that a zone is ahead of UTC. A zone that is not on a
 * half hour is rounded to the nearest half hour.
 */
export function workOverlap(myOffsetMinutes: number, yourOffsetMinutes: number): WorkOverlap {
  const shift = Math.round((myOffsetMinutes - yourOffsetMinutes) / SLOT_MINUTES);
  const cells = Array.from({ length: SLOTS_PER_DAY }, (_, slot) => ({
    mine: inWorkday(slot + shift),
    yours: inWorkday(slot),
  }));
  const shared = cells.filter(cell => cell.mine && cell.yours).length;
  return {
    cells,
    hours: (shared * SLOT_MINUTES) / 60,
    ranges: sharedRanges(cells),
    ahead: (shift * SLOT_MINUTES) / 60,
  };
}
