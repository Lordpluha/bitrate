import { resolve } from 'node:path'
import { mutationConfig } from '../../scripts/mutation/mutation-config.mjs'
import jestUnit from './test/jest-unit.json' with { type: 'json' }

export default mutationConfig({
  testRunner: 'jest',
  // Routing and API descriptions belong to the integration and E2E specs; seeders have none.
  mutate: [
    'src/**/*.ts',
    '!**/*.{controller,controllers,decorator,entity,swagger,seeder,fixtures,template}.ts',
    '!src/main*.ts',
  ],
  jest: {
    configFile: 'test/jest-unit.json',
    config: {
      // These compare the API with files outside it, which a sandbox copy does not have.
      testPathIgnorePatterns: [
        '/node_modules/',
        'session-cookies\\.unit-spec',
        'operational-env\\.unit-spec',
      ],
      moduleNameMapper: {
        ...jestUnit.moduleNameMapper,
        // Stryker runs a copy of this app one level deeper, where the relative path is wrong.
        '^@bitrate/support-core$': resolve(
          import.meta.dirname,
          '../../packages/support-core/src/index.ts',
        ),
        '^@bitrate/notification-(client|contracts)$': resolve(
          import.meta.dirname,
          '../../packages/notification-$1/src/index.ts',
        ),
      },
    },
  },
})
