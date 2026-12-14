// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ios/*', 'android/*'],
  },
  {
    rules: {
      // TypeScript already checks namespace members; this rule misreads
      // re-exported enums such as expo-notifications' AndroidImportance.
      'import/namespace': 'off',
      // React Compiler rule new to this preset; the existing effects predate it.
      'react-hooks/set-state-in-effect': 'warn',
      // Store screenshot mode is required inside `EXPO_PUBLIC_SCREENSHOT_MODE` checks, so builds
      // without the flag drop the module (a static import would keep it in the bundle).
      '@typescript-eslint/no-require-imports': ['warn', { allow: ['/screenshots/screenshot-link$'] }],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['TextInput'],
              message:
                "Use TextInput from '@/components/text-input': it resets letterSpacing and textAlign so a recycled iOS (Fabric) input doesn't inherit another input's text attributes.",
            },
            {
              name: 'react-native-google-mobile-ads',
              message:
                "Use adsSdk from '@/features/ads/ads-sdk': only it may load AdMob, lazily and only when the build and binary have ads.",
            },
          ],
        },
      ],
    },
  },
  {
    // Runs in Node at config time, not in the Metro bundle, so EXPO_PUBLIC_
    // inlining doesn't apply.
    files: ['app.config.ts'],
    rules: {
      'expo/no-env-var-destructuring': 'off',
    },
  },
  {
    // The wrapper itself is the one place that renders React Native's TextInput.
    files: ['src/components/text-input.tsx'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
]);
