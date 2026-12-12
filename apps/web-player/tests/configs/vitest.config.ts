import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const root = resolve(__dirname, '../..')

const alias = {
  '@': resolve(root, 'src'),
  '@app': resolve(root, 'src/app'),
  '@entities': resolve(root, 'src/entities'),
  '@features': resolve(root, 'src/features'),
  '@shared': resolve(root, 'src/shared'),
  '@views': resolve(root, 'src/views'),
  '@widgets': resolve(root, 'src/widgets'),
}

/**
 * Vitest resolves packages with Node's export conditions even under jsdom, which gives
 * `@bitrate/player` Svelte's server stubs and leaves its DOM access uninitialised. This condition
 * selects the same client files as `browser` and is Svelte's own, whereas `browser` would also
 * switch every other package: `@sentry/nextjs` then fails to import.
 */
const resolveInDom = { alias, conditions: ['svelte-custom-renderer'] }

export default defineConfig({
  root,
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: resolveInDom,
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./tests/setup.ts'],
          include: ['src/**/*.unit-spec.{ts,tsx}'],
        },
      },
      {
        plugins: [react()],
        resolve: resolveInDom,
        test: {
          name: 'integration',
          environment: 'jsdom',
          setupFiles: ['./tests/setup.ts'],
          include: ['src/**/*.int-spec.{ts,tsx}'],
          testTimeout: 30_000,
        },
      },
    ],
  },
})
