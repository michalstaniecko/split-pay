import app from '../../app.json';

/**
 * The app's display name (ADR-0022), read from `app.json` so the name lives in one place.
 * A brand name: never translated, and Polish copy leaves it undeclined.
 */
export const appName: string = app.expo.name;
