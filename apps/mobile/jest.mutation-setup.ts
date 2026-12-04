/**
 * Expo installs globals that load their module on first read. Under Stryker, Jest first reads them
 * while closing the environment, where loading a module is an error, so they are read here instead.
 */
for (const name of Object.keys(globalThis)) Reflect.get(globalThis, name)
