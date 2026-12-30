import { defineConfig } from 'vitest/config'

/** Specs that need a real Qdrant at QDRANT_INT_URL; skipped without it, except in CI. */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    root: './',
    include: ['src/**/*.int-spec.ts'],
  },
})
