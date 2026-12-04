import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

/**
 * Stryker cannot drive `ng test`, so mutation runs use plain Vitest with Angular's JIT compiler.
 * Only the layers without component templates work this way.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@app': resolve(import.meta.dirname, 'src/app'),
      '@testing': resolve(import.meta.dirname, 'src/testing'),
      '@domain': resolve(import.meta.dirname, 'src/app/domain'),
      '@application': resolve(import.meta.dirname, 'src/app/application'),
      '@infrastructure': resolve(import.meta.dirname, 'src/app/infrastructure'),
      '@presentation': resolve(import.meta.dirname, 'src/app/presentation'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/testing/mutation-setup.ts'],
    include: ['src/app/{domain,application,infrastructure}/**/*.unit-spec.ts'],
  },
})
