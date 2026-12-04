import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
})
