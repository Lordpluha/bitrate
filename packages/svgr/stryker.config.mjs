import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({ testRunner: 'vitest', mutate: ['src/**/*.mjs'] })
