import { type AppNotice, type LocalDate, NewAppNotice, type NoticeCopy } from '@split-pay/shared';
import { localDateOf } from '@/components/date-field-value';

export interface NoticeCopyForm {
  title: string;
  body: string;
  actionLabel: string;
}

/** The admin panel's notice form (#240) as typed; `parseNoticeForm` turns it into a notice. */
export interface NoticeForm {
  minVersion: string;
  maxVersion: string;
  ios: boolean;
  android: boolean;
  /** ISO times, so that editing a notice keeps the exact ones it has; the form picks whole days. */
  startsAt: string | null;
  endsAt: string | null;
  modal: boolean;
  dismissible: boolean;
  hasButton: boolean;
  /** Empty = the button opens the store page. */
  url: string;
  en: NoticeCopyForm;
  pl: NoticeCopyForm;
}

export type NoticeFormField = 'minVersion' | 'maxVersion' | 'platforms' | 'dates' | 'url' | 'en' | 'pl';

const NO_COPY: NoticeCopyForm = { title: '', body: '', actionLabel: '' };

export const emptyNoticeForm = (): NoticeForm => ({
  minVersion: '',
  maxVersion: '',
  ios: true,
  android: true,
  startsAt: null,
  endsAt: null,
  modal: false,
  dismissible: true,
  hasButton: true,
  url: '',
  en: NO_COPY,
  pl: NO_COPY,
});

const copyForm = (copy: NoticeCopy | undefined): NoticeCopyForm => ({ ...NO_COPY, ...copy });

export const noticeFormOf = (notice: AppNotice): NoticeForm => ({
  minVersion: notice.minVersion ?? '',
  maxVersion: notice.maxVersion,
  ios: notice.platforms.includes('ios'),
  android: notice.platforms.includes('android'),
  startsAt: notice.startsAt ?? null,
  endsAt: notice.endsAt ?? null,
  modal: notice.presentation === 'modal',
  dismissible: notice.dismissible,
  hasButton: notice.action !== undefined,
  url: typeof notice.action === 'object' ? notice.action.url : '',
  en: copyForm(notice.text.en),
  pl: copyForm(notice.text.pl),
});

const midnight = (date: LocalDate, daysLater = 0): string => {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day + daysLater).toISOString();
};

/** The first moment of a day on this device. */
export const startOfDay = (date: LocalDate): string => midnight(date);
/** `endsAt` is exclusive, so a notice shown through `date` ends when the next day starts. */
export const endOfDay = (date: LocalDate): string => midnight(date, 1);
export const firstDay = (startsAt: string): LocalDate => localDateOf(new Date(startsAt));
export const lastDay = (endsAt: string): LocalDate => localDateOf(new Date(Date.parse(endsAt) - 1));

const FIELD_OF_PATH: Record<string, NoticeFormField> = {
  minVersion: 'minVersion',
  maxVersion: 'maxVersion',
  platforms: 'platforms',
  startsAt: 'dates',
  endsAt: 'dates',
  action: 'url',
};

function fieldOf(path: readonly PropertyKey[]): NoticeFormField {
  if (path[0] === 'text') return path[1] === 'pl' ? 'pl' : 'en';
  return FIELD_OF_PATH[String(path[0])] ?? 'en';
}

function copyOf(copy: NoticeCopyForm, hasButton: boolean) {
  const label = copy.actionLabel.trim();
  return { title: copy.title, body: copy.body, ...(hasButton && label ? { actionLabel: label } : {}) };
}

const isBlank = (copy: NoticeCopyForm) => Object.values(copy).every((text: string) => text.trim() === '');

export type ParsedNoticeForm = { notice: NewAppNotice; errors: null } | { notice: null; errors: ReadonlySet<NoticeFormField> };

/** The form as a notice for the API, or the fields to correct. */
export function parseNoticeForm(form: NoticeForm): ParsedNoticeForm {
  const url = form.url.trim();
  const parsed = NewAppNotice.safeParse({
    maxVersion: form.maxVersion,
    ...(form.minVersion.trim() ? { minVersion: form.minVersion } : {}),
    platforms: [...(form.ios ? ['ios'] : []), ...(form.android ? ['android'] : [])],
    ...(form.startsAt ? { startsAt: form.startsAt } : {}),
    ...(form.endsAt ? { endsAt: form.endsAt } : {}),
    presentation: form.modal ? 'modal' : 'banner',
    // A modal always closes and is shown once, so the choice is only a banner's.
    dismissible: form.modal || form.dismissible,
    ...(form.hasButton ? { action: url ? { url } : 'store' } : {}),
    text: {
      en: copyOf(form.en, form.hasButton),
      ...(isBlank(form.pl) ? {} : { pl: copyOf(form.pl, form.hasButton) }),
    },
  });
  if (parsed.success) return { notice: parsed.data, errors: null };
  return { notice: null, errors: new Set(parsed.error.issues.map((issue) => fieldOf(issue.path))) };
}
