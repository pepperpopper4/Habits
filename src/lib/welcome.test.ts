import { afterEach, describe, expect, it } from 'vitest';
import { finishWelcome, markWelcome, welcomePending } from './welcome';

describe('welcome', () => {
  const previous = globalThis.localStorage;

  afterEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: previous });
  });

  it('shows the intro once for a new account', () => {
    const memory = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value);
        },
      },
    });
    expect(welcomePending('ada')).toBe(false);
    markWelcome('ada');
    expect(welcomePending('ada')).toBe(true);
    expect(welcomePending('bea')).toBe(false);
    finishWelcome('ada');
    expect(welcomePending('ada')).toBe(false);
  });
});
