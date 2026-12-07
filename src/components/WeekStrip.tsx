import type { StripDay } from '../lib/streak';

const LETTERS = ['s', 'm', 't', 'w', 't', 'f', 's'];

function letterFor(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return LETTERS[new Date(Date.UTC(year, month - 1, date)).getUTCDay()];
}

function Tick() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.3 3 3 6-6.6" />
    </svg>
  );
}

const SPOKEN: Record<StripDay['state'], string> = {
  kept: 'kept',
  missed: 'missed',
  rest: 'nothing scheduled',
  today: 'today, in progress',
};

/** The last seven days. Gold is a full day, a dash is a missed one, the ring is today. */
export function WeekStrip({ days }: { days: StripDay[] }) {
  return (
    <ol className="week-strip" aria-label="last 7 days">
      {days.map((day, index) => {
        const isToday = index === days.length - 1;
        const kept = day.state === 'kept';
        return (
          <li key={day.day} className={isToday ? 'week-day today' : 'week-day'} aria-label={`${letterFor(day.day)}, ${isToday && kept ? 'today, kept' : SPOKEN[day.state]}`}>
            <span className="week-letter" aria-hidden="true">
              {letterFor(day.day)}
            </span>
            <span className={`week-dot ${day.state}`} aria-hidden="true">
              {kept ? <Tick /> : null}
              {day.state === 'missed' ? <span className="week-dash" /> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
