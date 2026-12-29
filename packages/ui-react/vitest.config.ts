import path, { resolve } from 'node:path'
import { svgrPlugin } from '@lordpluha/vite-svgr'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const alias = {
  '@': resolve(import.meta.dirname, 'src'),
  '@assets': resolve(import.meta.dirname, 'assets'),
}

/* src/icons/svgr is generated and committed, but the source-hash cache in
   @lordpluha/svgr only skips regeneration when the SVGs and these options are unchanged (so keep
   the options equal to those in vite.config.ts) — a local edit still
   needs to reach these files before a spec imports them. Each of these projects is its own
   Vite instance with no config inherited from vite.config.ts, so each needs its own copy of
   this plugin rather than relying on build/dev/Storybook having already run it. */
const icons = () =>
  svgrPlugin({
    input: './assets/icons',
    output: 'src/icons/svgr',
    variables: ['primaryColor', 'secondaryColor'],
    format: ['pnpm', 'exec', 'biome', 'check', '--write'],
  })

export default defineConfig({
  plugins: [react()],
  test: {
    projects: [
      {
        plugins: [icons(), react()],
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./vitest-setup.ts'],
          include: ['src/**/*.unit-spec.{ts,tsx}'],
        },
      },
      {
        plugins: [icons(), react()],
        resolve: { alias },
        test: {
          name: 'integration',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./vitest-setup.ts'],
          include: ['src/**/*.int-spec.{ts,tsx}'],
        },
      },
      {
        plugins: [icons(), react()],
        resolve: { alias },
        test: {
          name: 'snapshot',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./vitest-setup.ts'],
          include: ['src/**/*.snapshot-spec.{ts,tsx}'],
        },
      },
      {
        /* Every story through axe in a real browser with the real CSS, so contrast counts too. */
        plugins: [icons(), tailwindcss(), react()],
        resolve: { alias },
        test: {
          name: 'a11y',
          globals: true,
          fileParallelism: false,
          testTimeout: 60_000,
          setupFiles: ['./vitest-browser-setup.ts'],
          include: ['src/**/*.a11y-spec.{ts,tsx}'],
          browser: {
            enabled: true,
            provider: playwright(),
            screenshotFailures: false,
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        plugins: [icons(), tailwindcss(), react()],
        resolve: { alias },
        test: {
          name: 'screenshot',
          globals: true,
          fileParallelism: false,
          testTimeout: 60_000,
          setupFiles: ['./vitest-browser-setup.ts'],
          include: ['src/**/*.screenshot-spec.{ts,tsx}'],
          browser: {
            enabled: true,
            provider: playwright({
              launchOptions: {
                args: [
                  '--font-render-hinting=none',
                  '--disable-font-subpixel-positioning',
                  '--disable-lcd-text',
                ],
              },
            }),
            screenshotFailures: false,
            expect: {
              toMatchScreenshot: {
                resolveScreenshotPath: (data) =>
                  path.join(
                    data.testFileDirectory,
                    '__screenshots__',
                    `${data.testName}-${data.browserName}${data.ext}`,
                  ),
              },
            },
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
