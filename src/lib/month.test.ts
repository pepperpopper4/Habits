import { describe, expect, it } from 'vitest';
import type { Track } from '../types';
import { firstMonth, monthCells, monthDay, monthsBetween } from './month';

const track: Track = {
  id: 'a',
  pair_id: 'p',
  owner_id: 'me',
  offer_id: null,
  name: 'read',
  kind: 'habit',
  gain: 1,
  loss: 1,
  starts_on: '2026-09-14',
  weekdays: 127,
  visibility: 'private',
  created_at: '2026-09-14T00:00:00Z',
};

describe('monthsBetween', () => {
  it('walks across a year end', () => {
    expect(monthsBetween('2026-11', '2027-02')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
  });
});

describe('monthCells', () => {
  it('starts on Monday', () => {
    const cells = monthCells('2026-12');
    expect(cells.slice(0, 2)).toEqual([null, '2026-12-01']);
    expect(cells.at(-1)).toBe('2026-12-31');
  });
});

describe('monthDay', () => {
  const boards = [{ ownerId: 'me', tracks: [track], checks: [{ id: 'c', pair_id: 'p', track_id: 'a', day: '2026-11-17' }] }];

  it('counts kept and scheduled', () => {
    expect(monthDay(boards, '2026-11-17', '2026-11-19')).toMatchObject({ kept: 1, total: 1, future: false });
    expect(monthDay(boards, '2026-11-18', '2026-11-19')).toMatchObject({ kept: 0, total: 1 });
  });

  it('marks days after today as future', () => {
    expect(monthDay(boards, '2026-11-20', '2026-11-19').future).toBe(true);
  });

  it('finds the first month', () => {
    expect(firstMonth(boards, '2026-11-19')).toBe('2026-09');
  });
});
