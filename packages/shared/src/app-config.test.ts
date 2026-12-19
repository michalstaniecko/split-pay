import { describe, expect, it } from 'vitest';
import { AppConfig } from './app-config';

const minSupported = { ios: '1.0.0', android: '1.0.1' };
const notice = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  maxVersion: '1.4.0',
  platforms: ['ios'],
  presentation: 'banner',
  dismissible: true,
  text: { en: { title: 'Heads up', body: 'Something changed.' } },
  ...overrides,
});

describe('AppConfig', () => {
  it('parses the /app-config response', () => {
    expect(AppConfig.parse({ minSupported, notices: [] })).toEqual({ minSupported, notices: [] });
  });

  it('rejects a minimum that is not a version', () => {
    expect(AppConfig.safeParse({ minSupported: { ios: 'latest', android: '1.0.0' }, notices: [] }).success).toBe(false);
  });

  it('skips a notice that does not parse and keeps the others', () => {
    const first = notice('5f0c6a4e-1b7a-4c1e-9a43-2f6f2d1f3b10');
    const last = notice('0b8f6a39-7d0e-4d5b-8a5c-1c1f0f7a2e44');
    const config = AppConfig.parse({ minSupported, notices: [first, { id: 'broken' }, notice('x', { text: {} }), last] });
    expect(config.notices.map((n) => n.id)).toEqual([first.id, last.id]);
  });

  it('drops fields this build does not know', () => {
    const config = AppConfig.parse({ minSupported, notices: [{ ...notice('5f0c6a4e-1b7a-4c1e-9a43-2f6f2d1f3b10'), audience: 'pro' }] });
    expect(config.notices[0]).not.toHaveProperty('audience');
  });
});
