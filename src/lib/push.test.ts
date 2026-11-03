import { describe, expect, it } from 'vitest';
import { applicationServerKey, pushPlace } from './push';

describe('pushPlace', () => {
  it('asks an iPhone in Safari to use the Home Screen icon', () => {
    expect(pushPlace({ ios: true, standalone: false, canPush: false })).toBe('install');
    expect(pushPlace({ ios: true, standalone: false, canPush: true })).toBe('install');
  });

  it('is ready once the Home Screen app can subscribe', () => {
    expect(pushPlace({ ios: true, standalone: true, canPush: true })).toBe('ready');
    expect(pushPlace({ ios: false, standalone: false, canPush: true })).toBe('ready');
  });

  it('stays quiet when the browser has no push support', () => {
    expect(pushPlace({ ios: false, standalone: false, canPush: false })).toBe('unsupported');
  });
});

describe('applicationServerKey', () => {
  it('decodes the public key to an uncompressed P-256 point', () => {
    const key = applicationServerKey();
    expect(key.length).toBe(65);
    expect(key[0]).toBe(4);
  });
});
