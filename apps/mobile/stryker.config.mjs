import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'jest',
  // The token scripts read packages/tailwind by a relative path a sandbox copy does not have.
  jest: { config: { testMatch: ['**/{lib,hooks}/**/*.unit-spec.ts?(x)'] } },
  mutate: ['{lib,hooks}/**/*.ts'],
  ignorePatterns: ['android', 'ios', '.expo'],
})
