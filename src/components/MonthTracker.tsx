import { useEffect, useMemo, useState } from 'react';
import { hapticSelection } from '../lib/haptics';
import { firstMonth, monthCells, monthDay, monthKey, monthsBetween, type MonthBoard } from '../lib/month';

const LETTERS = ['m', 't', 'w', 't', 'f', 's', 's'];

function monthTitle(month: string): string {
  const [year, index] = month.split('-').map(Number);
  const name = new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, index - 1, 1)));
  return `${name.toLowerCase()} ${year}`;
}

function shortDay(day: string): string {
  const [year, index, date] = day.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, index - 1, date)))
    .toLowerCase();
}

/** White for a day with nothing kept, through to full gold for a day with everything kept. */
function shade(kept: number, total: number): string {
  if (total === 0) return 'var(--surface)';
  const percent = Math.round((kept / total) * 100);
  return `color-mix(in srgb, var(--gold) ${percent}%, var(--surface))`;
}

function Chevron({ back }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={back ? 'M14.5 6 8.5 12l6 6' : 'm9.5 6 6 6-6 6'} />
    </svg>
  );
}

type Props = {
  boards: MonthBoard[];
  today: string;
};

export function MonthTracker({ boards, today }: Props) {
  const months = useMemo(() => monthsBetween(firstMonth(boards, today), monthKey(today)), [boards, today]);
  const [index, setIndex] = useState(months.length - 1);
  const [selected, setSelected] = useState(today);

  useEffect(() => {
    setIndex(months.length - 1);
    setSelected(today);
  }, [months, today]);

  const month = months[Math.min(index, months.length - 1)];
  const cells = useMemo(() => monthCells(month), [month]);
  const days = useMemo(
    () => new Map(cells.filter((day): day is string => day !== null).map((day) => [day, monthDay(boards, day, today)])),
    [cells, boards, today],
  );
  const fullDays = [...days.values()].filter((day) => day.total > 0 && day.kept === day.total).length;
  const picked = days.get(selected) ?? null;

  function go(delta: number) {
    const next = Math.max(0, Math.min(months.length - 1, index + delta));
    if (next === index) return;
    void hapticSelection();
    setIndex(next);
    const nextMonth = months[next];
    setSelected(nextMonth === monthKey(today) ? today : `${nextMonth}-01`);
  }

  return (
    <section className="month" aria-labelledby="month-title">
      <div className="month-head">
        <button type="button" className="month-arrow" aria-label="previous month" disabled={index === 0} onClick={() => go(-1)}>
          <Chevron back />
        </button>
        <div className="month-name">
          <h2 id="month-title" aria-live="polite">
            {monthTitle(month)}
          </h2>
          <span>
            {fullDays} full {fullDays === 1 ? 'day' : 'days'}
          </span>
        </div>
        <button
          type="button"
          className="month-arrow"
          aria-label="next month"
          disabled={index === months.length - 1}
          onClick={() => go(1)}
        >
          <Chevron />
        </button>
      </div>

      <div className="month-grid" aria-hidden="true">
        {LETTERS.map((letter, position) => (
          <span key={position} className="month-letter">
            {letter}
          </span>
        ))}
      </div>
      <div className="month-grid">
        {cells.map((day, position) => {
          if (!day) return <span key={`pad-${position}`} />;
          const info = days.get(day)!;
          const on = day === selected;
          const empty = !info.future && info.total === 0;
          return (
            <button
              key={day}
              type="button"
              className={['month-day', info.future ? 'future' : '', empty ? 'rest' : '', on ? 'on' : ''].filter(Boolean).join(' ')}
              style={info.future ? undefined : { background: shade(info.kept, info.total) }}
              disabled={info.future}
              aria-pressed={on}
              aria-label={`${shortDay(day)}, ${info.future ? 'upcoming' : info.total === 0 ? 'nothing scheduled' : `${info.kept} of ${info.total}`}`}
              onClick={() => {
                void hapticSelection();
                setSelected(day);
              }}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>

      <div className="month-legend" aria-hidden="true">
        <span>less</span>
        {[0, 25, 50, 75, 100].map((percent) => (
          <span
            key={percent}
            className="month-swatch"
            style={{ background: `color-mix(in srgb, var(--gold) ${percent}%, var(--surface))` }}
          />
        ))}
        <span>all</span>
      </div>

      {picked && !picked.future ? (
        <div className="month-detail">
          <div className="month-detail-head">
            <span className="track-name">{shortDay(picked.day)}</span>
            <span className="month-score">{picked.total === 0 ? 'rest' : `${picked.kept}/${picked.total}`}</span>
          </div>
          {picked.items.map((item) => (
            <div key={item.id} className={item.kept ? 'month-item kept' : 'month-item'}>
              <span>{item.name}</span>
              <span className="month-mark" aria-label={item.kept ? 'kept' : 'missed'}>
                {item.kept ? (
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m3.5 8.3 3 3 6-6.6" />
                  </svg>
                ) : (
                  <span className="week-dash" />
                )}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
