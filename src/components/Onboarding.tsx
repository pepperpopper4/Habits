import { useState } from 'react';

const PAGES = [
  {
    title: 'a shared day',
    body: 'A check marks a habit done or a vice avoided, and scores the gain. An empty box scores the loss, even on days nobody opens the app. The day locks at midnight.',
  },
  {
    title: 'private unless you share it',
    body: 'New habits stay private. Mark one public and friends can see that check on the feed and in the rankings. A nudge is one tap for someone on your board. It is not a message.',
  },
] as const;

type Props = {
  onDone: () => void;
};

export function Onboarding({ onDone }: Props) {
  const [page, setPage] = useState(0);
  const current = PAGES[page];
  const last = page === PAGES.length - 1;

  return (
    <main className="shell">
      <section className="auth-card" aria-labelledby="intro-title">
        <p className="brand">habits</p>
        <p className="intro-step">
          {page + 1} of {PAGES.length}
        </p>
        <h1 id="intro-title">{current.title}</h1>
        <p className="help">{current.body}</p>
        <div className="intro-dots" aria-hidden="true">
          {PAGES.map((item, index) => (
            <span key={item.title} className={index === page ? 'intro-dot on' : 'intro-dot'} />
          ))}
        </div>
        <div className="sheet-actions">
          {page > 0 ? (
            <button type="button" className="button" onClick={() => setPage((value) => value - 1)}>
              back
            </button>
          ) : null}
          <button type="button" className="button primary" onClick={() => (last ? onDone() : setPage((value) => value + 1))}>
            {last ? 'boards' : 'next'}
          </button>
        </div>
      </section>
    </main>
  );
}
