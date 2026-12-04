import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'vitest',
  vitest: { configFile: 'tests/configs/vitest.unit.config.ts' },
})
