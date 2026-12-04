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
 * Shared Stryker settings (ADR-0082). A workspace's `stryker.config.mjs` adds its test runner,
 * and `mutate` when its logic is not in `src/**\/*.ts`.
 */
export const mutationConfig = ({ mutate = ['src/**/*.ts'], ignorePatterns = [], ...options }) => ({
  mutate: [...mutate, ...NOT_MUTATED],
  ignorePatterns: [...IGNORED, ...ignorePatterns],
  // Copy and class names: their mutants survive by design and bury the useful ones.
  mutator: { excludedMutations: ['StringLiteral'] },
  coverageAnalysis: 'perTest',
  // Two processes keep a developer machine usable; a CI runner has four cores to itself.
  concurrency: process.env.CI ? 4 : 2,
  reporters: ['clear-text', 'json'],
  clearTextReporter: { logTests: false, reportTests: false },
  incrementalFile: 'reports/mutation/incremental.json',
  ...options,
})
