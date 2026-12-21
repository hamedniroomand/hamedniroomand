import type { Education } from '#shared/schemas/education';
import type { Experience } from '#shared/schemas/experience';

import { formatRange, formatYearMonth } from './format.ts';

/**
 * The work history on one time axis.
 * Full-time work is the main lane. Part-time work that ran beside it is the parallel lane.
 * The degree is a lane of its own. Two bars in different lanes can cover the same months.
 */
export type TrackLane = 'main' | 'parallel' | 'degree';

export interface TrackSpan {
  /** Months from the start of the axis. */
  offset: number;
  /** Length in months. A span is at least one month long. */
  months: number;
  range: string;
}

export interface TrackRole extends TrackSpan {
  title: string;
}

export interface TrackBar extends TrackSpan {
  slug: string;
  label: string;
  lane: TrackLane;
  /** The role titles in the order they happened. Empty for the degree. */
  roles: TrackRole[];
}

export interface TrackOverlap extends TrackSpan {
  /** The slugs of the bars that ran at the same time. */
  slugs: string[];
}

export interface Tracks {
  /** The first year on the axis. */
  startYear: number;
  /** The years on the axis, in order. */
  years: number[];
  /** The length of the axis in months. */
  months: number;
  bars: TrackBar[];
  /** The longest stretch with the most bars at one time. Absent when nothing overlaps. */
  peak?: TrackOverlap;
}

type TrackExperience = Pick<Experience, 'slug' | 'company' | 'type' | 'roles'>;
type TrackEducation = Pick<Education, 'degree' | 'field' | 'start' | 'end'>;

const PRESENT = 'present';
export const DEGREE_SLUG = 'degree';

/** The number of a month, counted from year 0. `present` is the month of `now`. */
function monthIndex(yearMonth: string, now: Date): number {
  if (yearMonth === PRESENT) return now.getUTCFullYear() * 12 + now.getUTCMonth();
  const [year, month] = yearMonth.split('-').map(Number);
  return year! * 12 + (month! - 1);
}

function yearMonthOf(index: number): string {
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

interface RawBar {
  slug: string;
  label: string;
  lane: TrackLane;
  start: number;
  /** The first month after the bar. */
  end: number;
  startLabel: string;
  endLabel: string;
  roles: { title: string; start: number; end: number; startLabel: string; endLabel: string }[];
}

function experienceBar(entry: TrackExperience, now: Date): RawBar {
  const roles = entry.roles
    .map(role => ({
      title: role.title,
      start: monthIndex(role.start, now),
      end: monthIndex(role.end, now) + 1,
      startLabel: role.start,
      endLabel: role.end,
    }))
    .sort((a, b) => a.start - b.start);
  const first = roles[0]!;
  const last = roles.reduce((latest, role) => (role.end > latest.end ? role : latest), first);
  return {
    slug: entry.slug,
    label: entry.company,
    lane: entry.type === 'full-time' ? 'main' : 'parallel',
    start: first.start,
    end: last.end,
    startLabel: first.startLabel,
    endLabel: last.endLabel,
    roles,
  };
}

function degreeBar(education: TrackEducation, now: Date): RawBar {
  return {
    slug: DEGREE_SLUG,
    label: `${education.degree} ${education.field}`,
    lane: 'degree',
    start: monthIndex(education.start, now),
    end: monthIndex(education.end, now) + 1,
    startLabel: education.start,
    endLabel: education.end,
    roles: [],
  };
}

/** Finds the longest run of months in which the most bars are active together. */
function findPeak(bars: RawBar[], axisStart: number, axisEnd: number): TrackOverlap | undefined {
  let best: { start: number; end: number; slugs: string[] } | undefined;
  let run: { start: number; end: number; slugs: string[] } | undefined;
  const close = (): void => {
    if (!run) return;
    const better =
      !best ||
      run.slugs.length > best.slugs.length ||
      (run.slugs.length === best.slugs.length && run.end - run.start > best.end - best.start);
    if (better) best = run;
    run = undefined;
  };
  for (let month = axisStart; month < axisEnd; month++) {
    const slugs = bars.filter(bar => bar.start <= month && month < bar.end).map(bar => bar.slug);
    const same = run && run.slugs.join() === slugs.join();
    if (same) run!.end = month + 1;
    else {
      close();
      if (slugs.length > 1) run = { start: month, end: month + 1, slugs };
    }
  }
  close();
  if (!best) return undefined;
  return {
    slugs: best.slugs,
    offset: best.start - axisStart,
    months: best.end - best.start,
    range: formatRange(yearMonthOf(best.start), yearMonthOf(best.end - 1)),
  };
}

/** The months of a bar in words. A job without an end is still running. */
function range(start: string, end: string): string {
  return end === PRESENT ? `${formatYearMonth(start)} – Present` : formatRange(start, end);
}

/** Puts the work history and the degree on one axis that starts in January and ends in December. */
export function buildTracks(
  experience: readonly TrackExperience[],
  education?: TrackEducation,
  now = new Date(),
): Tracks {
  const raw = experience.map(entry => experienceBar(entry, now));
  if (education) raw.push(degreeBar(education, now));
  const firstMonth = Math.min(...raw.map(bar => bar.start));
  const lastMonth = Math.max(...raw.map(bar => bar.end));
  const startYear = Math.floor(firstMonth / 12);
  const endYear = Math.floor((lastMonth - 1) / 12);
  const axisStart = startYear * 12;
  const years = Array.from({ length: endYear - startYear + 1 }, (_, index) => startYear + index);
  const bars: TrackBar[] = raw
    .map(bar => ({
      slug: bar.slug,
      label: bar.label,
      lane: bar.lane,
      offset: bar.start - axisStart,
      months: bar.end - bar.start,
      range: range(bar.startLabel, bar.endLabel),
      roles: bar.roles.map(role => ({
        title: role.title,
        offset: role.start - axisStart,
        months: role.end - role.start,
        range: range(role.startLabel, role.endLabel),
      })),
    }))
    .sort((a, b) => a.offset - b.offset);

  const peak = findPeak(raw, axisStart, axisStart + years.length * 12);
  return { startYear, years, months: years.length * 12, bars, ...(peak ? { peak } : {}) };
}
