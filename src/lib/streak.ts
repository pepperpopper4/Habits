import type { Check, Track } from '../types';
import { showsOn } from './score';

export type DayProgress = {
  day: string;
  kept: number;
  total: number;
};

export function shiftDay(isoDate: string, delta: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + delta));
  return date.toISOString().slice(0, 10);
}

/** How many of the owner's scheduled habits and vices were checked on a day. */
export function dayProgress(tracks: Track[], checks: Check[], ownerId: string, day: string): DayProgress {
  const active = tracks.filter((track) => track.owner_id === ownerId && showsOn(track, day));
  const checked = new Set(checks.filter((check) => check.day === day).map((check) => check.track_id));
  return { day, kept: active.filter((track) => checked.has(track.id)).length, total: active.length };
}

export function isFullDay(progress: DayProgress): boolean {
  return progress.total > 0 && progress.kept === progress.total;
}

/**
 * Full days in a row, ending on `day`. A day with nothing scheduled neither counts nor breaks
 * the run. If `day` itself is not full yet, the run ending the day before is returned, so a
 * streak does not read as zero before today is done.
 */
export function streakEnding(tracks: Track[], checks: Check[], ownerId: string, day: string): number {
  const owned = tracks.filter((track) => track.owner_id === ownerId);
  if (owned.length === 0) return 0;
  const first = owned.reduce((earliest, track) => (track.starts_on < earliest ? track.starts_on : earliest), owned[0].starts_on);
  let cursor = day;
  const today = dayProgress(tracks, checks, ownerId, day);
  if (!isFullDay(today)) cursor = shiftDay(day, -1);
  let count = 0;
  while (cursor >= first) {
    const progress = dayProgress(tracks, checks, ownerId, cursor);
    if (progress.total > 0) {
      if (!isFullDay(progress)) break;
      count += 1;
    }
    cursor = shiftDay(cursor, -1);
  }
  return count;
}

export type StripDay = DayProgress & { state: 'kept' | 'missed' | 'rest' | 'today' };

/** The last seven days, oldest first, ending today. */
export function weekStrip(tracks: Track[], checks: Check[], ownerId: string, today: string): StripDay[] {
  const days: StripDay[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = shiftDay(today, -offset);
    const progress = dayProgress(tracks, checks, ownerId, day);
    let state: StripDay['state'];
    if (progress.total === 0) state = offset === 0 ? 'today' : 'rest';
    else if (isFullDay(progress)) state = 'kept';
    else state = offset === 0 ? 'today' : 'missed';
    days.push({ ...progress, state });
  }
  return days;
}

/** A seventh full day in a row (and every seventh after it) wins the week. */
export function winsWeek(streak: number): boolean {
  return streak > 0 && streak % 7 === 0;
}
