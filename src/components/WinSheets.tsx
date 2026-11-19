import { useEffect, useId } from 'react';
import { hapticCelebrate, hapticMedium, hapticSuccess } from '../lib/haptics';
import type { StripDay } from '../lib/streak';
import { WeekStrip } from './WeekStrip';

type DayProps = {
  streak: number;
  strip: StripDay[];
  partner?: { name: string; streak: number } | null;
  onClose: () => void;
};

/** Medium win: the last habit of the day is checked and the streak grows by one. */
export function DayWonSheet({ streak, strip, partner, onClose }: DayProps) {
  const titleId = useId();
  useEffect(() => {
    void hapticSuccess();
  }, []);

  return (
    <div
      className="scrim win-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet win-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="win-band" aria-hidden="true">
          <span className="win-sun" />
        </div>
        <p className="win-number" aria-hidden="true">
          {streak}
        </p>
        <h2 id={titleId} className="win-title">
          <span className="sr-only">{streak} </span>day streak
        </h2>
        <WeekStrip days={strip} />
        {partner ? (
          <p className="win-partner">
            <span className="win-avatar" aria-hidden="true">
              {partner.name.charAt(0).toLowerCase()}
            </span>
            {partner.name.toLowerCase()} · {partner.streak}
          </p>
        ) : null}
        <button
          type="button"
          className="button primary wide win-cta"
          autoFocus
          onClick={() => {
            void hapticMedium();
            onClose();
          }}
        >
          done
        </button>
      </div>
    </div>
  );
}

type WeekProps = {
  fullDays: number;
  kept: number;
  streak: number;
  range: string;
  standings: { name: string; kept: number; mine: boolean }[];
  onClose: () => void;
};

/** Large win: a seventh full day in a row. Rare by design. */
export function WeekWonTakeover({ fullDays, kept, streak, range, standings, onClose }: WeekProps) {
  const titleId = useId();
  const top = Math.max(1, ...standings.map((row) => row.kept));
  useEffect(() => {
    void hapticCelebrate();
  }, []);

  return (
    <div className="week-won" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="week-won-top">
        <button type="button" className="week-won-close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
          </svg>
        </button>
      </div>
      <h2 id={titleId} className="week-won-title">
        week won
      </h2>
      <div className="week-won-center">
        <div className="week-won-sun">
          <p className="week-won-number">
            {fullDays}
            <span>/7</span>
          </p>
          <p className="week-won-range">{range}</p>
        </div>
      </div>
      <div className="week-won-tiles">
        <div className="week-won-tile">
          <strong>{kept}</strong>
          <span>kept</span>
        </div>
        <div className="week-won-tile">
          <strong>{streak}</strong>
          <span>day run</span>
        </div>
        <div className="week-won-tile">
          <strong>{fullDays}</strong>
          <span>full days</span>
        </div>
      </div>
      {standings.length > 1 ? (
        <div className="week-won-bars">
          {standings.map((row) => (
            <div key={row.name} className="week-won-bar">
              <span className="week-won-name">{row.mine ? 'you' : row.name.toLowerCase()}</span>
              <span className="week-won-track">
                <span
                  className={row.mine ? 'week-won-fill mine' : 'week-won-fill'}
                  style={{ width: `${Math.round((row.kept / top) * 100)}%` }}
                />
              </span>
              <span className="week-won-count">{row.kept}</span>
            </div>
          ))}
        </div>
      ) : null}
      <button
        type="button"
        className="button primary wide week-won-cta"
        autoFocus
        onClick={() => {
          void hapticMedium();
          onClose();
        }}
      >
        continue
      </button>
    </div>
  );
}
