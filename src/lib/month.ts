import type { Check, Track } from '../types';
import { showsOn } from './score';

export type MonthBoard = {
  ownerId: string;
  tracks: Track[];
  checks: Check[];
};

export type MonthDay = {
  day: string;
  kept: number;
  total: number;
  future: boolean;
  items: { id: string; name: string; kept: boolean }[];
};

export function monthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

/** Every month from the first one through the last one, oldest first ("2026-07"). */
export function monthsBetween(first: string, last: string): string[] {
  const months: string[] = [];
  let [year, month] = first.split('-').map(Number);
  const [endYear, endMonth] = last.split('-').map(Number);
  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

/** Days of a month laid out Monday first; null pads the first week. */
export function monthCells(month: string): (string | null)[] {
  const [year, index] = month.split('-').map(Number);
  const first = new Date(Date.UTC(year, index - 1, 1));
  const length = new Date(Date.UTC(year, index, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= length; day += 1) cells.push(`${month}-${String(day).padStart(2, '0')}`);
  return cells;
}

/** What was scheduled and kept on one day, across every board the person is on. */
export function monthDay(boards: MonthBoard[], day: string, today: string): MonthDay {
  if (day > today) return { day, kept: 0, total: 0, future: true, items: [] };
  const items = boards.flatMap((board) => {
    const checked = new Set(board.checks.filter((check) => check.day === day).map((check) => check.track_id));
    return board.tracks
      .filter((track) => track.owner_id === board.ownerId && showsOn(track, day))
      .map((track) => ({ id: track.id, name: track.name, kept: checked.has(track.id) }));
  });
  return { day, kept: items.filter((item) => item.kept).length, total: items.length, future: false, items };
}

/** The first month anything was scheduled, or today's month. */
export function firstMonth(boards: MonthBoard[], today: string): string {
  const starts = boards.flatMap((board) =>
    board.tracks.filter((track) => track.owner_id === board.ownerId).map((track) => track.starts_on),
  );
  if (starts.length === 0) return monthKey(today);
  return monthKey(starts.reduce((earliest, start) => (start < earliest ? start : earliest), starts[0]));
}
