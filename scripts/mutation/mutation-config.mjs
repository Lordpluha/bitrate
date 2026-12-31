/** Logic only: no JSX, barrels, types, DTOs, module wiring, generated code or test support. */
const NOT_MUTATED = [
  '!**/*.{test,spec}.*',
  '!**/*-spec.*',
  '!**/*.stories.*',
  '!**/*.d.ts',
  '!**/*.gen.ts',
  '!**/*.generated.ts',
  '!**/*.{dto,module,types,fixture,mock}.ts',
  '!**/index.ts',
  '!**/{generated,testing,__fixtures__,__mocks__,mocks,fixtures}/**',
]

/** Build output and reports a sandbox copy never needs. */
const IGNORED = [
  '.next',
  '.output',
  '.turbo',
  'coverage',
  'dist',
  'playwright-report',
  'storybook-static',
  'test-results',
]

/**
 * Shared Stryker settings (ADR-0083). A workspace's `stryker.config.mjs` adds its test runner,
 * and `mutate` when its logic is not in `src/**\/*.ts`.
 */
export const mutationConfig = ({ mutate = ['src/**/*.ts'], ignorePatterns = [], ...options }) => ({
  mutate: [...mutate, ...NOT_MUTATED],
  ignorePatterns: [...IGNORED, ...ignorePatterns],
  // Copy and class names: their mutants survive by design and bury the useful ones.
  mutator: { excludedMutations: ['StringLiteral'] },
  coverageAnalysis: 'perTest',
  // Two processes keep a developer machine usable; a CI runner has memory for three.
  concurrency: process.env.CI ? 3 : 2,
  // A mutant that loops forever may also allocate forever; only its own process should die.
  testRunnerNodeArgs: ['--max-old-space-size=3072'],
  // The first run of a large workspace takes 3 to 5 minutes in CI, and Stryker stops it after 5.
  dryRunTimeoutMinutes: 15,
  reporters: ['clear-text'],
  clearTextReporter: { logTests: false, reportTests: false },
  incrementalFile: 'reports/mutation/incremental.json',
  ...options,
})
