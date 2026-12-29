import { describe, expect, it } from 'vitest';
import { AppNotice, NewAppNotice, noticeAppliesTo, noticeStatus } from './app-notice';
import { type ClientVersion, clientVersionOf } from './app-version';

const updatePrompt = {
  id: '5f0c6a4e-1b7a-4c1e-9a43-2f6f2d1f3b10',
  maxVersion: '1.4.0',
  platforms: ['ios', 'android'],
  presentation: 'banner',
  dismissible: true,
  action: 'store',
  text: { en: { title: 'A new version is available', body: 'Update to get the latest fixes.', actionLabel: 'Update' } },
};

const notice = (overrides: Record<string, unknown> = {}): AppNotice => AppNotice.parse({ ...updatePrompt, ...overrides });
const ios = (version: string): ClientVersion => clientVersionOf('ios', version);
const android = (version: string): ClientVersion => clientVersionOf('android', version);
const now = new Date('2027-01-15T12:00:00Z');

describe('noticeAppliesTo', () => {
  it('shows a notice up to and including maxVersion', () => {
    expect(noticeAppliesTo(notice(), ios('1.3.9'), now)).toBe(true);
    expect(noticeAppliesTo(notice(), ios('1.4.0'), now)).toBe(true);
    expect(noticeAppliesTo(notice(), ios('1.4.1'), now)).toBe(false);
    expect(noticeAppliesTo(notice(), ios('1.10.0'), now)).toBe(false);
  });

  it('shows a notice from minVersion on, to target one broken version', () => {
    const broken = notice({ minVersion: '1.2.3', maxVersion: '1.2.3' });
    expect(noticeAppliesTo(broken, android('1.2.2'), now)).toBe(false);
    expect(noticeAppliesTo(broken, android('1.2.3'), now)).toBe(true);
    expect(noticeAppliesTo(broken, android('1.2.4'), now)).toBe(false);
  });

  it('shows a notice only on its platforms', () => {
    const iosOnly = notice({ platforms: ['ios'] });
    expect(noticeAppliesTo(iosOnly, ios('1.0.0'), now)).toBe(true);
    expect(noticeAppliesTo(iosOnly, android('1.0.0'), now)).toBe(false);
    expect(noticeAppliesTo(notice({ platforms: [] }), ios('1.0.0'), now)).toBe(false);
  });

  it('never shows a notice to the web or a client without version headers', () => {
    expect(noticeAppliesTo(notice(), clientVersionOf('web', '1.0.0'), now)).toBe(false);
    expect(noticeAppliesTo(notice(), { kind: 'current' }, now)).toBe(false);
  });

  it('shows a notice from startsAt, inclusive', () => {
    const starting = notice({ startsAt: '2027-01-15T12:00:00Z' });
    expect(noticeAppliesTo(starting, ios('1.0.0'), new Date('2027-01-15T11:59:59.999Z'))).toBe(false);
    expect(noticeAppliesTo(starting, ios('1.0.0'), new Date('2027-01-15T12:00:00Z'))).toBe(true);
  });

  it('hides a notice at endsAt, exclusive', () => {
    const ending = notice({ endsAt: '2027-01-15T12:00:00Z' });
    expect(noticeAppliesTo(ending, ios('1.0.0'), new Date('2027-01-15T11:59:59.999Z'))).toBe(true);
    expect(noticeAppliesTo(ending, ios('1.0.0'), new Date('2027-01-15T12:00:00Z'))).toBe(false);
  });

  it('compares dates written with a time zone offset as instants', () => {
    const starting = notice({ startsAt: '2027-01-15T13:00:00+01:00' });
    expect(noticeAppliesTo(starting, ios('1.0.0'), new Date('2027-01-15T11:59:59Z'))).toBe(false);
    expect(noticeAppliesTo(starting, ios('1.0.0'), new Date('2027-01-15T12:00:00Z'))).toBe(true);
  });
});

describe('AppNotice', () => {
  it('shows an unknown presentation as a banner', () => {
    expect(notice({ presentation: 'sheet' }).presentation).toBe('banner');
    expect(notice({ presentation: 'modal' }).presentation).toBe('modal');
  });

  it('requires English text and keeps other languages optional', () => {
    const pl = { title: 'Nowa wersja', body: 'Zaktualizuj aplikację.' };
    expect(notice({ text: { en: updatePrompt.text.en, pl } }).text.pl).toEqual(pl);
    expect(AppNotice.safeParse({ ...updatePrompt, text: { pl } }).success).toBe(false);
  });

  it('opens a store page or a web link, nothing else', () => {
    expect(notice({ action: { url: 'https://tabwick.app/news' } }).action).toEqual({ url: 'https://tabwick.app/news' });
    expect(AppNotice.safeParse({ ...updatePrompt, action: { url: 'javascript:alert(1)' } }).success).toBe(false);
    expect(AppNotice.safeParse({ ...updatePrompt, action: 'share' }).success).toBe(false);
  });

  it('rejects a target version that is not MAJOR.MINOR.PATCH', () => {
    expect(AppNotice.safeParse({ ...updatePrompt, maxVersion: '1.4' }).success).toBe(false);
  });
});

describe('NewAppNotice (#240)', () => {
  const { id: _, ...entered } = updatePrompt;
  const accepts = (fields: Record<string, unknown>) => NewAppNotice.safeParse({ ...entered, ...fields }).success;

  it('takes a notice an admin entered, one targeted version and an https link included', () => {
    expect(accepts({})).toBe(true);
    expect(accepts({ minVersion: '1.4.0', action: { url: 'https://tabwick.app' } })).toBe(true);
  });

  it.each([
    ['no platform', { platforms: [] }],
    ['an unknown presentation', { presentation: 'popup' }],
    ['a link without https', { action: { url: 'http://tabwick.app' } }],
    ['a minimum above the maximum', { minVersion: '1.10.0' }],
    ['an end at its start', { startsAt: '2027-01-01T00:00:00Z', endsAt: '2027-01-01T01:00:00+01:00' }],
    ['a blank English title', { text: { en: { title: ' ', body: 'Body' } } }],
  ])('refuses %s', (_, fields) => {
    expect(accepts(fields)).toBe(false);
  });
});

describe('noticeStatus', () => {
  const startsAt = '2027-01-01T00:00:00Z';
  const endsAt = '2027-02-01T00:00:00Z';

  it.each([
    ['2026-12-31T23:59:59Z', 'scheduled'],
    [startsAt, 'active'],
    [endsAt, 'ended'],
  ])('at %s is %s', (now, status) => {
    expect(noticeStatus({ startsAt, endsAt }, new Date(now))).toBe(status);
  });

  it('is active without dates', () => {
    expect(noticeStatus({}, new Date(startsAt))).toBe('active');
  });
});
