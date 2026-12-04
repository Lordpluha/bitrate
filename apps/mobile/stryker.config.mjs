import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'jest',
  jest: {
    config: {
      setupFiles: ['./jest.setup.ts', './jest.mutation-setup.ts'],
      // The token scripts read packages/tailwind by a relative path a sandbox copy does not have.
      testMatch: ['**/{lib,hooks}/**/*.unit-spec.ts?(x)'],
    },
  },
  mutate: ['{lib,hooks}/**/*.ts'],
  ignorePatterns: ['android', 'ios', '.expo'],
})
