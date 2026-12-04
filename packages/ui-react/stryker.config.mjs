import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  // Reads the stylesheets for Storybook's token pages; it ships in no app.
  mutate: ['src/**/*.ts', '!src/styles/token-docs.ts'],
})
