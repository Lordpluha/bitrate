import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  // Presentation is components and templates, whose specs need Angular's own test builder.
  mutate: ['src/app/{domain,application,infrastructure}/**/*.ts'],
})
