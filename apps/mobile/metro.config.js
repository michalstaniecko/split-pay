const { getSentryExpoConfig } = require('@sentry/react-native/metro');

// Expo's default config plus Sentry debug ids (source maps). No web replay or feedback
// widget: they would record what people see and type.
const config = getSentryExpoConfig(__dirname, { includeWebReplay: false, includeWebFeedback: false });
const { transformer, resolver } = config;

// Lingui: compile `.po` catalogs on import (src/i18n/i18n.ts).
config.transformer = {
  ...transformer,
  babelTransformerPath: require.resolve('@lingui/metro-transformer/expo'),
};

// Dev bundles load `.env*` files from the app root through `require.context`, but Expo only
// parses `.env`, `.env.local` and `.env.{development,production}[.local]` as env files. Any
// other one (e.g. `.env.staging.local`, see AGENTS.md) would be compiled as JS and crash Metro.
const escapedAppDir = __dirname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unparsableEnvFile = new RegExp(
  `^${escapedAppDir}[\\/\\\\]\\.env\\.(?!(?:local|development|production)(?:\\.local)?$)[^\\/\\\\]+$`,
);
const { blockList } = resolver;

config.resolver = {
  ...resolver,
  sourceExts: [...resolver.sourceExts, 'po', 'pot'],
  blockList: [...(Array.isArray(blockList) ? blockList : blockList ? [blockList] : []), unparsableEnvFile],
};

module.exports = config;
