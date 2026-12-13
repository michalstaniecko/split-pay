import { describe, expect, it } from 'vitest';

import { RELEASE_KEEP_RULES, withReleaseKeepRules } from '../../app.config';

// The generated android/app/proguard-rules.pro (Expo SDK 58) ends with these lines.
const TEMPLATE = `# Add any project specific keep options here:
-keep class com.facebook.react.turbomodule.** { *; }
`;

describe('withReleaseKeepRules', () => {
  const patched = withReleaseKeepRules(TEMPLATE);

  it('keeps the no-arg constructor of Room databases, which Room instantiates by reflection', () => {
    // Without the constructor, R8 full mode breaks WorkManager's WorkDatabase_Impl and the
    // release build crashes on launch (Play internal versionCode 7).
    expect(RELEASE_KEEP_RULES).toMatch(/^-keep class \* extends androidx\.room\.RoomDatabase \{ <init>\(\); \}$/m);
  });

  it('appends the rules after the existing ones', () => {
    expect(patched).toBe(`${TEMPLATE}\n${RELEASE_KEEP_RULES}`);
  });

  it('starts the rules on a new line when the file has no trailing newline', () => {
    expect(withReleaseKeepRules('-keep class a.B')).toBe(`-keep class a.B\n\n${RELEASE_KEEP_RULES}`);
  });

  it('leaves an already patched file unchanged', () => {
    expect(withReleaseKeepRules(patched)).toBe(patched);
  });
});
