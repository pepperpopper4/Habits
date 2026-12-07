import { describe, expect, it } from 'vitest';
import type { Check, Track } from '../types';
import { dayProgress, shiftDay, streakEnding, weekStrip, winsWeek } from './streak';

function track(id: string, weekdays = 127, starts_on = '2026-11-01'): Track {
  return {
    id,
    pair_id: 'p',
    owner_id: 'me',
    offer_id: null,
    name: id,
    kind: 'habit',
    gain: 1,
    loss: 1,
    starts_on,
    weekdays,
    visibility: 'private',
    created_at: '2026-11-01T00:00:00Z',
  };
}

function check(trackId: string, day: string): Check {
  return { id: `${trackId}-${day}`, pair_id: 'p', track_id: trackId, day };
}

function fullDays(ids: string[], days: string[]): Check[] {
  return days.flatMap((day) => ids.map((id) => check(id, day)));
}

describe('shiftDay', () => {
  it('crosses month ends', () => {
    expect(shiftDay('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('dayProgress', () => {
  it('counts only what is scheduled that day', () => {
    const tracks = [track('a'), track('b', 0b0000001)];
    const progress = dayProgress(tracks, [check('a', '2026-11-17')], 'me', '2026-11-17');
    expect(progress.total).toBe(1);
    expect(progress.kept).toBe(1);
  });
});

describe('streakEnding', () => {
  const tracks = [track('a'), track('b')];

  it('counts full days back from today', () => {
    const checks = fullDays(['a', 'b'], ['2026-11-15', '2026-11-16', '2026-11-17']);
    expect(streakEnding(tracks, checks, 'me', '2026-11-17')).toBe(3);
  });

  it('keeps yesterday’s run while today is unfinished', () => {
    const checks = [...fullDays(['a', 'b'], ['2026-11-15', '2026-11-16']), check('a', '2026-11-17')];
    expect(streakEnding(tracks, checks, 'me', '2026-11-17')).toBe(2);
  });

  it('stops at a partial day', () => {
    const checks = [...fullDays(['a', 'b'], ['2026-11-16', '2026-11-17']), check('a', '2026-11-15')];
    expect(streakEnding(tracks, checks, 'me', '2026-11-17')).toBe(2);
  });

  it('is zero with nothing kept', () => {
    expect(streakEnding(tracks, [], 'me', '2026-11-17')).toBe(0);
  });
});

describe('weekStrip', () => {
  it('returns seven days ending today', () => {
    const strip = weekStrip([track('a')], [check('a', '2026-11-16')], 'me', '2026-11-17');
    expect(strip).toHaveLength(7);
    expect(strip[6].day).toBe('2026-11-17');
    expect(strip[6].state).toBe('today');
    expect(strip[5].state).toBe('kept');
    expect(strip[4].state).toBe('missed');
  });
});

describe('winsWeek', () => {
  it('fires on every seventh day', () => {
    expect(winsWeek(7)).toBe(true);
    expect(winsWeek(14)).toBe(true);
    expect(winsWeek(6)).toBe(false);
    expect(winsWeek(0)).toBe(false);
  });
});
