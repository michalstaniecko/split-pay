import { AppNotice } from '@split-pay/shared';
import { describe, expect, it } from 'vitest';
import {
  emptyNoticeForm,
  endOfDay,
  firstDay,
  lastDay,
  type NoticeForm,
  noticeFormOf,
  parseNoticeForm,
  startOfDay,
} from './notice-form';

const english = { title: 'New version', body: 'Update for the latest fixes.', actionLabel: '' };
const filled = (fields: Partial<NoticeForm> = {}): NoticeForm => ({
  ...emptyNoticeForm(),
  maxVersion: '1.0.0',
  en: english,
  ...fields,
});
const errorsOf = (form: NoticeForm) => [...(parseNoticeForm(form).errors ?? [])];

describe('parseNoticeForm', () => {
  it('reads the shortest update prompt: a banner to the store on both platforms', () => {
    expect(parseNoticeForm(filled()).notice).toEqual({
      maxVersion: '1.0.0',
      platforms: ['ios', 'android'],
      presentation: 'banner',
      dismissible: true,
      action: 'store',
      text: { en: { title: 'New version', body: 'Update for the latest fixes.' } },
    });
  });

  it('drops what a notice without a button or a modal does not use', () => {
    const { notice } = parseNoticeForm(
      filled({ hasButton: false, url: 'https://tabwick.app', en: { ...english, actionLabel: 'Open' }, modal: true, dismissible: false }),
    );
    expect(notice).toMatchObject({ presentation: 'modal', dismissible: true, text: { en: { title: 'New version' } } });
    expect(notice).not.toHaveProperty('action');
    expect(notice?.text.en).not.toHaveProperty('actionLabel');
  });

  it.each<[string, Partial<NoticeForm>, string[]]>([
    ['nothing typed', { maxVersion: '', en: emptyNoticeForm().en }, ['maxVersion', 'en']],
    ['a short version', { maxVersion: '1.0' }, ['maxVersion']],
    ['a minimum above the maximum', { minVersion: '1.1.0' }, ['minVersion']],
    ['no platform', { ios: false, android: false }, ['platforms']],
    ['an end before the start', { startsAt: startOfDay('2027-01-05'), endsAt: endOfDay('2027-01-01') }, ['dates']],
    ['a link that is not https', { url: 'http://tabwick.app' }, ['url']],
    ['half of the Polish text', { pl: { title: 'Nowa wersja', body: '', actionLabel: '' } }, ['pl']],
  ])('points at the field to correct: %s', (_, fields, errors) => {
    expect(errorsOf(filled(fields))).toEqual(errors);
  });
});

describe('noticeFormOf', () => {
  it('gives the same notice back when nothing is changed, exact times included', () => {
    const notice = AppNotice.parse({
      id: '00000000-0000-4000-8000-000000000001',
      minVersion: '1.0.0',
      maxVersion: '1.2.0',
      platforms: ['android'],
      startsAt: '2027-01-01T10:15:00.000Z',
      endsAt: '2027-02-01T08:30:00.000Z',
      presentation: 'banner',
      dismissible: false,
      action: { url: 'https://tabwick.app/news' },
      text: { en: { title: 'News', body: 'Read more.', actionLabel: 'Open' }, pl: { title: 'Nowości', body: 'Więcej.' } },
    });
    const { id: _, ...fields } = notice;
    expect(parseNoticeForm(noticeFormOf(notice)).notice).toEqual(fields);
  });
});

describe('notice days', () => {
  it('shows a notice through the whole last day', () => {
    expect(firstDay(startOfDay('2027-01-05'))).toBe('2027-01-05');
    expect(lastDay(endOfDay('2027-01-05'))).toBe('2027-01-05');
    expect(endOfDay('2027-01-31')).toBe(startOfDay('2027-02-01'));
  });
});
