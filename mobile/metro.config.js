const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const shared = path.resolve(__dirname, '../shared');

// El paquete de reglas está fuera de mobile/: Metro tiene que vigilarlo y
// resolver su "zod" desde los node_modules de esta app.
config.watchFolders = [shared];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
config.resolver.extraNodeModules = { '@farmastock/shared': shared };

module.exports = config;
