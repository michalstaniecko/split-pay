import { describe, expect, it } from 'vitest';

import { withUploadKeySigning } from '../../app.config';

// The part of Expo's generated android/app/build.gradle (SDK 58) that the plugin edits.
const TEMPLATE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}
`;

describe('withUploadKeySigning', () => {
  const patched = withUploadKeySigning(TEMPLATE);

  it('adds a release signing config read from Gradle properties', () => {
    expect(patched).toContain(`    signingConfigs {
        release {
            if (findProperty('TABWICK_UPLOAD_STORE_FILE')) {
                storeFile file(findProperty('TABWICK_UPLOAD_STORE_FILE'))
                storePassword findProperty('TABWICK_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('TABWICK_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('TABWICK_UPLOAD_KEY_PASSWORD')
            }
        }
        debug {`);
  });

  it('signs the release build type with it when the key is configured', () => {
    const release = patched.slice(patched.indexOf('release {', patched.indexOf('buildTypes {')));
    expect(release).toMatch(
      /^ {12}signingConfig findProperty\('TABWICK_UPLOAD_STORE_FILE'\) \? signingConfigs\.release : signingConfigs\.debug$/m,
    );
  });

  it('keeps the debug build type on the debug key', () => {
    const debug = patched.slice(patched.indexOf('debug {', patched.indexOf('buildTypes {')));
    expect(debug.split('\n')[1]).toBe('            signingConfig signingConfigs.debug');
  });

  it('leaves an already patched file unchanged', () => {
    expect(withUploadKeySigning(patched)).toBe(patched);
  });

  it('throws if the template no longer has a release build type signed with the debug key', () => {
    expect(() => withUploadKeySigning(TEMPLATE.replace(/signingConfig signingConfigs\.debug\n {12}minify/, 'minify'))).toThrow(
      /release buildType/,
    );
  });
});
