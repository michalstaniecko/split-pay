import { describe, expect, it } from 'vitest';
import { storePageUrl } from './store-page';

const appStore = 'https://apps.apple.com/app/id1';
const playStore = 'https://play.google.com/store/apps/details?id=app.tabwick&hl=pl';
const website = 'https://tabwick.app';

describe('storePageUrl (the update button)', () => {
  it('opens the configured store listing of the platform', () => {
    expect(storePageUrl('ios', { appStore, playStore, website })).toBe(appStore);
    expect(storePageUrl('android', { appStore, playStore, website })).toBe(playStore);
  });

  it('on Android, derives the Play listing from the package when none is configured', () => {
    expect(storePageUrl('android', { androidPackage: 'app.tabwick', website })).toBe(
      'https://play.google.com/store/apps/details?id=app.tabwick',
    );
  });

  it('falls back to the website, which links to the stores', () => {
    expect(storePageUrl('ios', { appStore: '', website })).toBe(website);
    expect(storePageUrl('android', { website })).toBe(website);
  });

  it('has nothing to open when nothing is configured', () => {
    expect(storePageUrl('ios', {})).toBeUndefined();
  });
});
