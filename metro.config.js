const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// i18n-js v4 ships ESM by default which Metro can't resolve.
// Use extraNodeModules to alias it to the CommonJS build without
// intercepting all module resolutions (which breaks ESM packages like expo-notifications).
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  "i18n-js": path.resolve(__dirname, "node_modules/i18n-js/dist/require"),
};

module.exports = config;
