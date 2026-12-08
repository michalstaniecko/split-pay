import { describe, expect, it } from 'vitest';
import { parseScreenshotParams } from './screenshot-params';

const G = '9b0ee42a-fd75-4d9e-a128-9aad345725f9';

describe('parseScreenshotParams', () => {
  it('ignores links without screenshot params', () => {
    expect(parseScreenshotParams('/')).toEqual({});
    expect(parseScreenshotParams(`/groups/${G}`)).toEqual({});
    expect(parseScreenshotParams('/g/abc?reason=join')).toEqual({});
  });

  it('reads theme, language, scroll and detent', () => {
    expect(parseScreenshotParams('/?theme=fresh-dark&lang=pl&scroll=365&detent=0.7')).toEqual({
      theme: { family: 'fresh', scheme: 'dark' },
      lang: 'pl',
      scroll: 365,
      detent: 0.7,
    });
  });

  it('drops unknown or out-of-range values', () => {
    expect(parseScreenshotParams('/?theme=neon-dark&lang=de&scroll=-5&detent=1.5')).toEqual({});
    expect(parseScreenshotParams('/?theme=classic&scroll=abc&detent=0')).toEqual({});
  });

  it('prefills the composer draft only on a group link', () => {
    expect(parseScreenshotParams(`/groups/${G}/expense-form?amount=86.40&title=Seafood%20lunch`)).toEqual({
      draft: { groupId: G, amount: '86.40', title: 'Seafood lunch' },
    });
    expect(parseScreenshotParams(`/groups/${G}?title=Taxi`).draft).toEqual({ groupId: G, amount: '', title: 'Taxi' });
    expect(parseScreenshotParams('/?amount=10').draft).toBeUndefined();
  });

  it('signs in only from the sign-in route with both email and code', () => {
    expect(parseScreenshotParams('/sign-in?email=alex%40example.com&otp=424242').signIn).toEqual({
      email: 'alex@example.com',
      otp: '424242',
    });
    expect(parseScreenshotParams('sign-in?email=alex%40example.com&otp=424242').signIn).toBeDefined();
    expect(parseScreenshotParams('/sign-in?email=alex%40example.com').signIn).toBeUndefined();
    expect(parseScreenshotParams('/?email=alex%40example.com&otp=424242').signIn).toBeUndefined();
  });
});
