/** What an admin redaction leaves in place of a reported entry title, member name or group name (#220, ADR-0032). */
export const REDACTED_TEXT = '—';

/** Whether an admin redacted this text after a report: the UI then says the content was removed. */
export function isRedacted(text: string | null): boolean {
  return text === REDACTED_TEXT;
}
