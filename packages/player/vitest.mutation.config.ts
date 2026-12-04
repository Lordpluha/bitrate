import { defineConfig } from 'vitest/config'

/** Mutation runs repeat the specs thousands of times, so they leave out the browser projects. */
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.unit-spec.ts'],
  },
})
