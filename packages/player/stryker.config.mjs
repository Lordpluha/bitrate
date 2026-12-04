import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  // The element layer is covered by the browser specs, which mutation runs leave out.
  mutate: ['src/{contract,engine}/**/*.ts'],
})
