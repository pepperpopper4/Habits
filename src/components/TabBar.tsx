import type { ReactNode } from 'react';
import { hapticSelection } from '../lib/haptics';

type Tab = 'boards' | 'feed' | 'rankings' | 'profile';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  {
    id: 'boards',
    label: 'boards',
    icon: (
      <Icon>
        <path d="M4 10.6 12 4l8 6.6V19a1 1 0 0 1-1 1h-4.2v-5.2H9.2V20H5a1 1 0 0 1-1-1z" />
      </Icon>
    ),
  },
  {
    id: 'feed',
    label: 'feed',
    icon: (
      <Icon>
        <path d="M4 12h3.2l2.3-5 5 10 2.3-5H20" />
      </Icon>
    ),
  },
  {
    id: 'rankings',
    label: 'rankings',
    icon: (
      <Icon>
        <circle cx="9" cy="12" r="5.6" />
        <circle cx="15" cy="12" r="5.6" />
      </Icon>
    ),
  },
  {
    id: 'profile',
    label: 'profile',
    icon: (
      <Icon>
        <circle cx="12" cy="8.4" r="3.6" />
        <path d="M5 20c1.2-3.6 3.9-5.6 7-5.6s5.8 2 7 5.6" />
      </Icon>
    ),
  },
];

export type { Tab };

type Props = {
  tab: Tab;
  onChange: (tab: Tab) => void;
};

export function TabBar({ tab, onChange }: Props) {
  return (
    <nav className="tabbar" aria-label="Sections">
      <div className="tabbar-inner">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'tab on' : 'tab'}
            aria-label={item.label}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => {
              if (item.id !== tab) void hapticSelection();
              onChange(item.id);
            }}
          >
            <span className="tab-dot">{item.icon}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
