import type { Experience } from '#shared/schemas/experience';

type DatedExperience = Pick<Experience, 'slug' | 'company' | 'type' | 'roles'>;

const PRESENT = 'present';

function monthIndex(yearMonth: string, now: Date): number {
  if (yearMonth === PRESENT) return now.getUTCFullYear() * 12 + now.getUTCMonth();
  const [year, month] = yearMonth.split('-').map(Number);
  return year! * 12 + (month! - 1);
}

/** The first and the last month of a job. The last month counts as worked. */
function span(entry: DatedExperience, now: Date): { start: number; end: number } {
  return {
    start: Math.min(...entry.roles.map(role => monthIndex(role.start, now))),
    end: Math.max(...entry.roles.map(role => monthIndex(role.end, now))),
  };
}

/**
 * The full-time job that a part-time job ran beside, or undefined.
 * When more than one full-time job covers the same months, the longest overlap wins.
 * A résumé names it, so that two jobs in the same years do not read as a mistake.
 */
export function concurrentCompany(
  entry: DatedExperience,
  all: readonly DatedExperience[],
  now = new Date(),
): string | undefined {
  if (entry.type === 'full-time') return undefined;
  const own = span(entry, now);
  let best: { company: string; months: number } | undefined;
  for (const other of all) {
    if (other.slug === entry.slug || other.type !== 'full-time') continue;
    const theirs = span(other, now);
    const months = Math.min(own.end, theirs.end) - Math.max(own.start, theirs.start) + 1;
    if (months > 0 && months > (best?.months ?? 0)) best = { company: other.company, months };
  }
  return best?.company;
}
