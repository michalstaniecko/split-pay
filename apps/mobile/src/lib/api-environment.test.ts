import { describe, expect, it } from 'vitest';
import { isStagingApi } from './api-environment';

describe('isStagingApi', () => {
  it('recognizes the staging API however its URL is written', () => {
    expect(isStagingApi('https://api-stage.splitpay.on.ihumbak.website')).toBe(true);
    expect(isStagingApi('https://api-stage.splitpay.on.ihumbak.website/')).toBe(true);
  });

  it('is false for production and local development', () => {
    expect(isStagingApi('https://api.tabwick.app')).toBe(false);
    expect(isStagingApi('http://localhost:3000')).toBe(false);
  });
});
