import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

/**
 * Mutation runs repeat the specs thousands of times, so they leave out the browser projects,
 * and use the committed icons instead of regenerating them.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, 'src'),
      '@assets': resolve(import.meta.dirname, 'assets'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest-setup.ts'],
    include: ['src/**/*.{unit,int}-spec.{ts,tsx}'],
  },
})
