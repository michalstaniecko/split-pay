import { describe, expect, it } from 'vitest';
import { CONSENT_RETRY_MS, shouldGatherConsent } from './consent-gate';

const at = (ms: number) => ms;

describe('shouldGatherConsent: when consent is gathered', () => {
  it('gathers once per launch, as soon as ads are allowed', () => {
    expect(shouldGatherConsent({ status: 'idle' }, { allowed: true, trigger: 'allowed', now: at(0) })).toBe(true);
  });

  it('never gathers while ads are not allowed (ad-free user, ads-off build, flag off)', () => {
    for (const trigger of ['allowed', 'foreground'] as const) {
      expect(shouldGatherConsent({ status: 'idle' }, { allowed: false, trigger, now: at(0) })).toBe(false);
      expect(
        shouldGatherConsent({ status: 'failed', lastAttemptAt: 0 }, { allowed: false, trigger, now: at(10 * 60_000) }),
      ).toBe(false);
    }
  });

  it('does not start a second gathering while one runs', () => {
    expect(
      shouldGatherConsent({ status: 'running', lastAttemptAt: 0 }, { allowed: true, trigger: 'foreground', now: at(120_000) }),
    ).toBe(false);
  });

  it('does not gather again in this launch once it has succeeded', () => {
    expect(
      shouldGatherConsent({ status: 'gathered', lastAttemptAt: 0 }, { allowed: true, trigger: 'foreground', now: at(120_000) }),
    ).toBe(false);
  });
});

describe('shouldGatherConsent: retrying after a failure', () => {
  it('retries when the app comes to the foreground', () => {
    expect(
      shouldGatherConsent(
        { status: 'failed', lastAttemptAt: 0 },
        { allowed: true, trigger: 'foreground', now: at(CONSENT_RETRY_MS) },
      ),
    ).toBe(true);
  });

  it('retries at most once per 60 s', () => {
    expect(CONSENT_RETRY_MS).toBe(60_000);
    expect(
      shouldGatherConsent({ status: 'failed', lastAttemptAt: 1_000 }, { allowed: true, trigger: 'foreground', now: at(60_999) }),
    ).toBe(false);
  });

  it('waits for the foreground rather than retrying on a re-render', () => {
    expect(
      shouldGatherConsent({ status: 'failed', lastAttemptAt: 0 }, { allowed: true, trigger: 'allowed', now: at(120_000) }),
    ).toBe(false);
  });
});
