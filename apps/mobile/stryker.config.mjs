import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'

export default mutationConfig({
  testRunner: 'jest',
  mutate: ['{lib,hooks,scripts}/**/*.ts'],
  ignorePatterns: ['android', 'ios', '.expo'],
})
